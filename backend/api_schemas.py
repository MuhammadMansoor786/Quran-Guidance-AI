from typing import Dict, List, Literal, Optional, Union

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator


class ZakatUshrRequest(BaseModel):
    mode: Literal["zakat", "ushr"]

    cash: float = Field(0, ge=0, allow_inf_nan=False)
    gold_value: float = Field(0, ge=0, allow_inf_nan=False)
    silver_value: float = Field(0, ge=0, allow_inf_nan=False)
    business_inventory: float = Field(0, ge=0, allow_inf_nan=False)
    investments: float = Field(0, ge=0, allow_inf_nan=False)
    liabilities: float = Field(0, ge=0, allow_inf_nan=False)
    nisab_standard: Literal["silver", "gold"] = "silver"
    current_nisab_threshold: Optional[float] = Field(None, gt=0, allow_inf_nan=False)
    gold_rate_per_gram: Optional[float] = Field(None, gt=0, allow_inf_nan=False)
    silver_rate_per_gram: Optional[float] = Field(None, gt=0, allow_inf_nan=False)

    crop_name: Optional[str] = Field(None, max_length=120)
    crop_value: Optional[float] = Field(None, ge=0, allow_inf_nan=False)
    crop_weight: Optional[float] = Field(None, ge=0, allow_inf_nan=False)
    crop_unit: Optional[str] = Field(None, max_length=30)
    irrigation_type: Optional[Literal["rain_fed", "irrigated"]] = None

    @model_validator(mode="after")
    def validate_mode_inputs(self):
        if self.mode == "zakat":
            if self.current_nisab_threshold is None:
                required_rate = (
                    self.silver_rate_per_gram
                    if self.nisab_standard == "silver"
                    else self.gold_rate_per_gram
                )
                if required_rate is None:
                    raise ValueError(
                        "Provide current_nisab_threshold or the selected metal rate per gram."
                    )
        else:
            if self.irrigation_type is None:
                raise ValueError("irrigation_type is required for an Ushr calculation.")
            if self.crop_value is None and self.crop_weight is None:
                raise ValueError("Provide crop_value, crop_weight, or both.")
        return self


class ZakatCalculationResponse(BaseModel):
    mode: Literal["zakat"] = "zakat"
    total_assets: float
    liabilities: float
    net_wealth: float
    nisab_standard: Literal["silver", "gold"]
    nisab_threshold: float
    nisab_reached: bool
    zakat_rate: float = 0.025
    zakat_due: float
    asset_breakdown: Dict[str, float]


class UshrCalculationResponse(BaseModel):
    mode: Literal["ushr"] = "ushr"
    crop_name: Optional[str]
    crop_value: Optional[float]
    crop_weight: Optional[float]
    crop_unit: Optional[str]
    irrigation_type: Literal["rain_fed", "irrigated"]
    ushr_rate: float
    ushr_due_value: Optional[float]
    ushr_due_weight: Optional[float]
    breakdown: Dict[str, Union[float, str, None]]


class HalalCheckRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    language: Optional[str] = Field("roman", max_length=20)


class HalalCheckResponse(BaseModel):
    status: Literal["Halal", "Haram", "Mushbooh / Doubtful"]
    summary: str
    reasoning: str
    islamic_references: List[str]


class WirasatRequest(BaseModel):
    net_estate: float = Field(..., ge=0, allow_inf_nan=False)
    husband: int = Field(0, ge=0, le=1)
    wives: int = Field(0, ge=0, le=4)
    sons: int = Field(0, ge=0)
    daughters: int = Field(0, ge=0)
    father: int = Field(0, ge=0, le=1)
    mother: int = Field(0, ge=0, le=1)
    full_brothers: int = Field(0, ge=0)
    full_sisters: int = Field(0, ge=0)

    @model_validator(mode="after")
    def validate_spouse(self):
        if self.husband and self.wives:
            raise ValueError("A deceased person cannot have both a surviving husband and wives.")
        return self


class HeirDistribution(BaseModel):
    heir_group: str
    count: int
    share_fraction: str
    percentage: float
    amount_per_person: float
    total_amount: float
    share_type: str


class WirasatResponse(BaseModel):
    net_estate: float
    heirs: List[HeirDistribution]
    total_distributed: float
    undistributed_amount: float
    awl_applied: bool
    radd_applied: bool


class AdminStatsResponse(BaseModel):
    total_users: int
    total_admins: int
    total_clients: int
    total_ai_queries: int
    total_recitation_logs: int
    total_calculator_usage: int
    zakat_calculations: int
    ushr_calculations: int
    inheritance_calculations: int


class AdminUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    is_admin: bool
    created_at: datetime


class AdminRoleUpdate(BaseModel):
    is_admin: bool


class AdminChatLogItem(BaseModel):
    id: int
    user_id: int
    user_name: str
    user_email: str
    user_prompt: str
    ai_response: str
    timestamp: datetime


class AdminHalalSearchItem(BaseModel):
    id: int
    user_id: int
    user_name: str
    user_email: str
    query: str
    result: str
    timestamp: datetime


class RecitationHistoryCreate(BaseModel):
    surah_number: int = Field(..., ge=1, le=114)
    surah_name: str = Field(..., min_length=1, max_length=100)
    ayah_range: str = Field(..., min_length=1, max_length=100)
    accuracy_score: float = Field(..., ge=0, le=100, allow_inf_nan=False)


class RecitationHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    surah_number: int
    surah_name: str
    ayah_range: str
    accuracy_score: float
    created_at: datetime


class PersonalRecitationHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    surah_number: int
    surah_name: str
    ayah_range: str
    accuracy_score: float
    created_at: datetime


class DuaFavoriteResponse(BaseModel):
    dua_id: str


class MemorizedAyahResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    surah_number: int
    ayah_number: int
    review_count: int
    date_memorized: date
