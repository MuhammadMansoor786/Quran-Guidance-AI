# Shariah Calculation and Halal/Haram Verification Report

Automated checks invoked the FastAPI route handlers using an isolated temporary SQLite database. This verifies the endpoint calculation and classification logic without reading or modifying the configured MySQL database.

| Test Case | Input Data | Islamic Shariah Formula / Rule | Actual App Output | PASS/FAIL Status |
|---|---|---|---|---|
| Zakat: net wealth and due | Cash 400,000; gold 250,000; silver 50,000; business 100,000; debts 100,000; Nisab 150,000 | Net wealth = eligible assets − deductible debts = 700,000; above Nisab, Zakat = 2.5% × net wealth = 17,500. | Net wealth 700,000.00; Zakat due 17,500.00 | **PASS** |
| Ushr: rain-fed crop | Crop value 200,000; rain-fed irrigation | Ushr = crop value × 10% = 20,000. | Rate 10%; Ushr due 20,000.00 | **PASS** |
| Ushr: irrigated crop | Crop value 200,000; irrigated irrigation | Ushr = crop value × 5% = 10,000. | Rate 5%; Ushr due 10,000.00 | **PASS** |
| Wirasat: wife, son, daughter | Net estate 1,200,000; 1 wife; 1 son; 1 daughter | Wife receives 1/8 because descendants survive; the residue (7/8) is divided 2:1 between son and daughter. | Wives (shared) 150,000.00; Sons (shared 2:1) 700,000.00; Daughters (shared 2:1) 350,000.00 | **PASS** |
| Wirasat: father, mother, two daughters | Net estate 600,000; 1 father; 1 mother; 2 daughters; no sons | Mother and father each receive 1/6 with descendants; two daughters share 2/3 equally. Shares total the estate. | Mother 100,000.00; Daughters (shared 2:1) 400,000.00 (200,000.00 each); Father 100,000.00 | **PASS** |
| Halal checker: E120 | Ingredient code E120 | Expected Haram under this checker's conservative interpretation; scholarly/certification assessments differ. | Status Haram; Carmine (cochineal) is classified as Haram under this checker's conservative interpretation; scholarly and certification assessments differ. | **PASS** |
| Halal checker: E471 | Ingredient code E471 | Expected Mushbooh / Doubtful because the mono- and diglycerides source may be plant- or animal-derived. | Status Mushbooh / Doubtful; Mono- and diglycerides may be plant-derived or animal-derived. | **PASS** |
| Halal checker: E300 | Ingredient code E300 | Expected Halal; ascorbic acid (vitamin C) is generally considered permissible. | Status Halal; E300 is ascorbic acid (vitamin C), generally considered permissible. | **PASS** |

**Final summary: 8/8 passed; 0 failed.**

Note: E120 assessments differ among scholars and certification bodies. This report checks the status configured in this application; consult the relevant scholar or halal certifier for a product-specific ruling.
