import os
import sys
import tempfile
from math import isclose
from pathlib import Path
from types import SimpleNamespace

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
REPORT_PATH = PROJECT_ROOT / "VERIFICATION_REPORT.md"


def verify():
    with tempfile.TemporaryDirectory(prefix="quran-guidance-verification-") as temp_dir:
        db_path = Path(temp_dir) / "verification.sqlite3"
        os.environ["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
        sys.path.insert(0, str(BACKEND_DIR))

        import main as backend
        import models
        from database import SessionLocal

        session = SessionLocal()
        try:
            user = models.User(
                name="Verification Runner",
                email="verification@example.test",
                password_hash="not-used",
            )
            session.add(user)
            session.commit()
            user_id = user.id
        finally:
            session.close()
        test_user = SimpleNamespace(id=user_id, is_admin=False)

        rows = []

        def invoke_endpoint(endpoint, payload):
            db = SessionLocal()
            try:
                if endpoint == "/api/zakat-ushr":
                    request = backend.ZakatUshrRequest.model_validate(payload)
                    result = backend.calculate_zakat_ushr(request, test_user, db)
                elif endpoint == "/api/wirasat":
                    request = backend.WirasatRequest.model_validate(payload)
                    result = backend.calculate_wirasat_distribution(request, test_user, db)
                elif endpoint == "/api/halal-check":
                    request = backend.HalalCheckRequest.model_validate(payload)
                    result = backend.check_halal_status(request, test_user, db)
                else:
                    raise ValueError(f"Unrecognized verification endpoint: {endpoint}")
                return result.model_dump()
            finally:
                db.close()

        def run_case(name, input_data, rule, endpoint, payload, check, describe):
            try:
                output = invoke_endpoint(endpoint, payload)
                actual = describe(output)
                passed = check(output)
            except Exception as error:
                actual = f"ERROR: {type(error).__name__}: {error}"
                passed = False

            rows.append({
                "name": name,
                "input": input_data,
                "rule": rule,
                "actual": str(actual).replace("|", "\\|").replace("\n", " "),
                "status": "PASS" if passed else "FAIL",
            })

        run_case(
            "Zakat: net wealth and due",
            "Cash 400,000; gold 250,000; silver 50,000; business 100,000; debts 100,000; Nisab 150,000",
            "Net wealth = eligible assets − deductible debts = 700,000; above Nisab, Zakat = 2.5% × net wealth = 17,500.",
            "/api/zakat-ushr",
            {
                "mode": "zakat",
                "cash": 400000,
                "gold_value": 250000,
                "silver_value": 50000,
                "business_inventory": 100000,
                "liabilities": 100000,
                "current_nisab_threshold": 150000,
            },
            lambda result: isclose(result["net_wealth"], 700000) and isclose(result["zakat_due"], 17500),
            lambda result: f"Net wealth {result['net_wealth']:,.2f}; Zakat due {result['zakat_due']:,.2f}",
        )

        for irrigation, label, rate, expected in (
            ("rain_fed", "Rain-fed", 10, 20000),
            ("irrigated", "Irrigated", 5, 10000),
        ):
            run_case(
                f"Ushr: {label.lower()} crop",
                f"Crop value 200,000; {label.lower()} irrigation",
                f"Ushr = crop value × {rate}% = {expected:,}.",
                "/api/zakat-ushr",
                {
                    "mode": "ushr",
                    "crop_value": 200000,
                    "irrigation_type": irrigation,
                },
                lambda result, due=expected: isclose(result["ushr_due_value"], due),
                lambda result: f"Rate {result['ushr_rate'] * 100:g}%; Ushr due {result['ushr_due_value']:,.2f}",
            )

        def heir_amounts(output):
            return {row["heir_group"]: row for row in output["heirs"]}

        run_case(
            "Wirasat: wife, son, daughter",
            "Net estate 1,200,000; 1 wife; 1 son; 1 daughter",
            "Wife receives 1/8 because descendants survive; the residue (7/8) is divided 2:1 between son and daughter.",
            "/api/wirasat",
            {
                "net_estate": 1200000,
                "wives": 1,
                "sons": 1,
                "daughters": 1,
            },
            lambda result: (
                isclose(heir_amounts(result)["Wives (shared)"]["total_amount"], 150000)
                and isclose(heir_amounts(result)["Sons (shared 2:1)"]["total_amount"], 700000)
                and isclose(heir_amounts(result)["Daughters (shared 2:1)"]["total_amount"], 350000)
            ),
            lambda result: "; ".join(
                f"{name} {heir_amounts(result)[name]['total_amount']:,.2f}"
                for name in ("Wives (shared)", "Sons (shared 2:1)", "Daughters (shared 2:1)")
            ),
        )

        run_case(
            "Wirasat: father, mother, two daughters",
            "Net estate 600,000; 1 father; 1 mother; 2 daughters; no sons",
            "Mother and father each receive 1/6 with descendants; two daughters share 2/3 equally. Shares total the estate.",
            "/api/wirasat",
            {
                "net_estate": 600000,
                "father": 1,
                "mother": 1,
                "daughters": 2,
                "sons": 0,
            },
            lambda result: (
                isclose(heir_amounts(result)["Mother"]["total_amount"], 100000)
                and isclose(heir_amounts(result)["Daughters (shared 2:1)"]["total_amount"], 400000)
                and isclose(heir_amounts(result)["Daughters (shared 2:1)"]["amount_per_person"], 200000)
                and isclose(heir_amounts(result)["Father"]["total_amount"], 100000)
            ),
            lambda result: "; ".join(
                f"{name} {heir_amounts(result)[name]['total_amount']:,.2f}"
                + (
                    f" ({heir_amounts(result)[name]['amount_per_person']:,.2f} each)"
                    if name == "Daughters (shared 2:1)"
                    else ""
                )
                for name in ("Mother", "Daughters (shared 2:1)", "Father")
            ),
        )

        for query, expected, description in (
            ("E120", "Haram", "Expected Haram under this checker's conservative interpretation; scholarly/certification assessments differ."),
            ("E471", "Mushbooh / Doubtful", "Expected Mushbooh / Doubtful because the mono- and diglycerides source may be plant- or animal-derived."),
            ("E300", "Halal", "Expected Halal; ascorbic acid (vitamin C) is generally considered permissible."),
        ):
            run_case(
                f"Halal checker: {query}",
                f"Ingredient code {query}",
                description,
                "/api/halal-check",
                {"query": query},
                lambda result, status=expected: result["status"] == status,
                lambda result: f"Status {result['status']}; {result['summary']}",
            )

        from database import engine

        engine.dispose()

    passed = sum(row["status"] == "PASS" for row in rows)
    total = len(rows)
    report_lines = [
        "# Shariah Calculation and Halal/Haram Verification Report",
        "",
        "Automated checks invoked the FastAPI route handlers using an isolated temporary SQLite database. "
        "This verifies the endpoint calculation and classification logic without reading or modifying the configured MySQL database.",
        "",
        "| Test Case | Input Data | Islamic Shariah Formula / Rule | Actual App Output | PASS/FAIL Status |",
        "|---|---|---|---|---|",
    ]
    report_lines.extend(
        f"| {row['name']} | {row['input']} | {row['rule']} | {row['actual']} | **{row['status']}** |"
        for row in rows
    )
    report_lines.extend([
        "",
        f"**Final summary: {passed}/{total} passed; {total - passed} failed.**",
        "",
        "Note: E120 assessments differ among scholars and certification bodies. This report checks the status "
        "configured in this application; consult the relevant scholar or halal certifier for a product-specific ruling.",
        "",
    ])
    REPORT_PATH.write_text("\n".join(report_lines), encoding="utf-8")

    print(f"Verification summary: {passed}/{total} passed; {total - passed} failed.")
    print(f"Report written to: {REPORT_PATH}")
    for row in rows:
        print(f"{row['status']}: {row['name']} — {row['actual']}")
    return 0 if passed == total else 1


if __name__ == "__main__":
    raise SystemExit(verify())
