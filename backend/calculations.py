from api_schemas import (
    UshrCalculationResponse,
    ZakatCalculationResponse,
    ZakatUshrRequest,
)

GOLD_NISAB_GRAMS = 87.48
SILVER_NISAB_GRAMS = 612.36
ZAKAT_RATE = 0.025


def calculate_zakat(payload: ZakatUshrRequest) -> ZakatCalculationResponse:
    asset_breakdown = {
        "cash": payload.cash,
        "gold_value": payload.gold_value,
        "silver_value": payload.silver_value,
        "business_inventory": payload.business_inventory,
        "investments": payload.investments,
    }
    total_assets = sum(asset_breakdown.values())
    net_wealth = total_assets - payload.liabilities

    if payload.current_nisab_threshold is not None:
        nisab_threshold = payload.current_nisab_threshold
    elif payload.nisab_standard == "silver":
        if payload.silver_rate_per_gram is None:
            raise ValueError("A silver rate is required to calculate silver Nisab.")
        nisab_threshold = SILVER_NISAB_GRAMS * payload.silver_rate_per_gram
    else:
        if payload.gold_rate_per_gram is None:
            raise ValueError("A gold rate is required to calculate gold Nisab.")
        nisab_threshold = GOLD_NISAB_GRAMS * payload.gold_rate_per_gram

    nisab_reached = net_wealth >= nisab_threshold
    return ZakatCalculationResponse(
        total_assets=total_assets,
        liabilities=payload.liabilities,
        net_wealth=net_wealth,
        nisab_standard=payload.nisab_standard,
        nisab_threshold=nisab_threshold,
        nisab_reached=nisab_reached,
        zakat_due=net_wealth * ZAKAT_RATE if nisab_reached else 0,
        asset_breakdown=asset_breakdown,
    )


def calculate_ushr(payload: ZakatUshrRequest) -> UshrCalculationResponse:
    if payload.irrigation_type is None:
        raise ValueError("An irrigation type is required to calculate Ushr.")
    rate = 0.10 if payload.irrigation_type == "rain_fed" else 0.05
    due_value = payload.crop_value * rate if payload.crop_value is not None else None
    due_weight = payload.crop_weight * rate if payload.crop_weight is not None else None
    return UshrCalculationResponse(
        crop_name=payload.crop_name,
        crop_value=payload.crop_value,
        crop_weight=payload.crop_weight,
        crop_unit=payload.crop_unit,
        irrigation_type=payload.irrigation_type,
        ushr_rate=rate,
        ushr_due_value=due_value,
        ushr_due_weight=due_weight,
        breakdown={
            "crop_value": payload.crop_value,
            "crop_weight": payload.crop_weight,
            "crop_unit": payload.crop_unit,
            "rate": rate,
            "ushr_due_value": due_value,
            "ushr_due_weight": due_weight,
        },
    )
