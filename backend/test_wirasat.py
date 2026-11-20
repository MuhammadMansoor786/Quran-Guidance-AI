import unittest

from pydantic import ValidationError
from api_schemas import WirasatRequest, ZakatUshrRequest
from calculations import calculate_ushr, calculate_zakat
from wirasat import calculate_wirasat


class WirasatCalculationTests(unittest.TestCase):
    def test_children_share_residue_two_to_one_after_fixed_shares(self):
        result = calculate_wirasat(
            WirasatRequest(
                net_estate=1200,
                wives=1,
                sons=1,
                daughters=1,
                mother=1,
            )
        )
        rows = {heir.heir_group: heir for heir in result.heirs}
        self.assertAlmostEqual(rows["Wives (shared)"].total_amount, 150)
        self.assertAlmostEqual(rows["Mother"].total_amount, 200)
        self.assertAlmostEqual(rows["Sons (shared 2:1)"].total_amount, 566.6666667)
        self.assertAlmostEqual(rows["Daughters (shared 2:1)"].total_amount, 283.3333333)
        self.assertAlmostEqual(result.total_distributed, 1200)

    def test_awl_reduces_all_fixed_shares_proportionally(self):
        result = calculate_wirasat(
            WirasatRequest(net_estate=1200, husband=1, mother=1, full_sisters=2)
        )
        rows = {heir.heir_group: heir for heir in result.heirs}
        self.assertTrue(result.awl_applied)
        self.assertEqual(rows["Husband"].share_fraction, "3/8")
        self.assertEqual(rows["Mother"].share_fraction, "1/8")
        self.assertEqual(rows["Full sisters"].share_fraction, "1/2")
        self.assertAlmostEqual(result.total_distributed, 1200)

    def test_radd_excludes_spouse_and_increases_other_fixed_heirs(self):
        result = calculate_wirasat(
            WirasatRequest(net_estate=1200, husband=1, mother=1, daughters=1)
        )
        rows = {heir.heir_group: heir for heir in result.heirs}
        self.assertTrue(result.radd_applied)
        self.assertEqual(rows["Husband"].share_fraction, "1/4")
        self.assertEqual(rows["Mother"].share_fraction, "3/16")
        self.assertEqual(rows["Daughters (shared 2:1)"].share_fraction, "9/16")
        self.assertAlmostEqual(result.total_distributed, 1200)

    def test_father_blocks_full_siblings(self):
        result = calculate_wirasat(
            WirasatRequest(
                net_estate=900,
                father=1,
                mother=1,
                full_brothers=1,
                full_sisters=1,
            )
        )
        rows = {heir.heir_group: heir for heir in result.heirs}
        self.assertEqual(rows["Full brothers (shared 2:1)"].share_fraction, "0/1")
        self.assertEqual(rows["Full sisters"].share_fraction, "0/1")
        self.assertAlmostEqual(result.total_distributed, 900)

    def test_father_gets_fixed_share_and_residue_with_only_daughters(self):
        result = calculate_wirasat(
            WirasatRequest(net_estate=1200, wives=2, daughters=1, father=1)
        )
        rows = {heir.heir_group: heir for heir in result.heirs}
        self.assertEqual(rows["Wives (shared)"].share_fraction, "1/8")
        self.assertEqual(rows["Daughters (shared 2:1)"].share_fraction, "1/2")
        self.assertEqual(rows["Father"].share_fraction, "3/8")
        self.assertAlmostEqual(rows["Father"].total_amount, 450)
        self.assertAlmostEqual(result.total_distributed, 1200)

    def test_requests_reject_invalid_ushr_and_conflicting_spouses(self):
        with self.assertRaises(ValidationError):
            ZakatUshrRequest(mode="ushr", crop_value=200)
        with self.assertRaises(ValidationError):
            WirasatRequest(net_estate=1000, husband=1, wives=1)
        with self.assertRaises(ValidationError):
            WirasatRequest(net_estate=1000, full_brothers=-1)

    def test_silver_nisab_defaults_from_current_silver_rate(self):
        result = calculate_zakat(
            ZakatUshrRequest(
                mode="zakat",
                cash=2000,
                liabilities=500,
                silver_rate_per_gram=2,
            )
        )
        self.assertAlmostEqual(result.nisab_threshold, 1224.72)
        self.assertAlmostEqual(result.net_wealth, 1500)
        self.assertAlmostEqual(result.zakat_due, 37.5)

    def test_zakat_is_zero_below_nisab_and_when_debt_exceeds_assets(self):
        below_nisab = calculate_zakat(
            ZakatUshrRequest(mode="zakat", cash=99, current_nisab_threshold=100)
        )
        debt_exceeds = calculate_zakat(
            ZakatUshrRequest(
                mode="zakat",
                cash=99,
                liabilities=150,
                current_nisab_threshold=100,
            )
        )
        self.assertEqual(below_nisab.zakat_due, 0)
        self.assertEqual(debt_exceeds.net_wealth, -51)
        self.assertEqual(debt_exceeds.zakat_due, 0)

    def test_ushr_rates_apply_to_crop_value_and_weight(self):
        rain_fed = calculate_ushr(
            ZakatUshrRequest(
                mode="ushr",
                crop_value=1000,
                crop_weight=10,
                crop_unit="kg",
                irrigation_type="rain_fed",
            )
        )
        irrigated = calculate_ushr(
            ZakatUshrRequest(
                mode="ushr",
                crop_value=1000,
                crop_weight=10,
                crop_unit="kg",
                irrigation_type="irrigated",
            )
        )
        self.assertEqual(rain_fed.ushr_due_value, 100)
        self.assertEqual(rain_fed.ushr_due_weight, 1)
        self.assertEqual(irrigated.ushr_due_value, 50)
        self.assertEqual(irrigated.ushr_due_weight, 0.5)


if __name__ == "__main__":
    unittest.main()
