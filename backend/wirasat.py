from fractions import Fraction
from typing import Dict

from api_schemas import HeirDistribution, WirasatRequest, WirasatResponse


GROUP_LABELS = {
    "husband": "Husband",
    "wives": "Wives (shared)",
    "mother": "Mother",
    "father": "Father",
    "sons": "Sons (shared 2:1)",
    "daughters": "Daughters (shared 2:1)",
    "brothers": "Full brothers (shared 2:1)",
    "sisters": "Full sisters",
}
SPOUSE_GROUPS = {"husband", "wives"}


def _fraction_label(value: Fraction) -> str:
    return f"{value.numerator}/{value.denominator}"


def calculate_wirasat(request: WirasatRequest) -> WirasatResponse:
    """Calculate the requested Sunni fixed shares, residue, Awl, and Radd."""
    counts = {
        "husband": request.husband,
        "wives": request.wives,
        "mother": request.mother,
        "father": request.father,
        "sons": request.sons,
        "daughters": request.daughters,
        "brothers": request.full_brothers,
        "sisters": request.full_sisters,
    }
    active_groups = {group for group, count in counts.items() if count > 0}
    shares: Dict[str, Fraction] = {}
    share_types: Dict[str, str] = {}
    has_children = request.sons > 0 or request.daughters > 0
    sibling_count = request.full_brothers + request.full_sisters

    if request.husband:
        shares["husband"] = Fraction(1, 4) if has_children else Fraction(1, 2)
        share_types["husband"] = "fixed"
    if request.wives:
        shares["wives"] = Fraction(1, 8) if has_children else Fraction(1, 4)
        share_types["wives"] = "fixed"

    if request.mother:
        shares["mother"] = (
            Fraction(1, 6)
            if has_children or sibling_count >= 2
            else Fraction(1, 3)
        )
        share_types["mother"] = "fixed"

    if request.father and has_children:
        shares["father"] = Fraction(1, 6)
        share_types["father"] = "fixed"

    if request.sons == 0 and request.daughters:
        shares["daughters"] = (
            Fraction(1, 2) if request.daughters == 1 else Fraction(2, 3)
        )
        share_types["daughters"] = "fixed"

    siblings_are_blocked = has_children or request.father == 1
    if (
        not siblings_are_blocked
        and request.full_brothers == 0
        and request.full_sisters > 0
    ):
        shares["sisters"] = (
            Fraction(1, 2)
            if request.full_sisters == 1
            else Fraction(2, 3)
        )
        share_types["sisters"] = "fixed"

    fixed_total = sum(shares.values(), Fraction(0, 1))
    awl_applied = fixed_total > 1
    radd_applied = False

    if awl_applied:
        shares = {group: share / fixed_total for group, share in shares.items()}
        for group in shares:
            share_types[group] = "fixed (Awl-adjusted)"
        fixed_total = Fraction(1, 1)

    asabah_weights: Dict[str, int] = {}
    if not awl_applied:
        if request.sons:
            asabah_weights["sons"] = request.sons * 2
            if request.daughters:
                asabah_weights["daughters"] = request.daughters
        elif request.father and request.daughters:
            asabah_weights["father"] = 1
        elif request.father and not has_children:
            asabah_weights["father"] = 1
        elif not has_children and not request.father and request.full_brothers:
            asabah_weights["brothers"] = request.full_brothers * 2
            if request.full_sisters:
                asabah_weights["sisters"] = request.full_sisters

    if asabah_weights:
        residue = Fraction(1, 1) - fixed_total
        weight_total = sum(asabah_weights.values())
        for group, weight in asabah_weights.items():
            shares[group] = shares.get(group, Fraction(0, 1)) + residue * Fraction(
                weight, weight_total
            )
            share_types[group] = (
                "fixed and residuary" if group in share_types else "residuary"
            )
    elif fixed_total < 1:
        radd_groups = [
            group
            for group in shares
            if group not in SPOUSE_GROUPS and shares[group] > 0
        ]
        radd_total = sum((shares[group] for group in radd_groups), Fraction(0, 1))
        if radd_total:
            residue = Fraction(1, 1) - fixed_total
            for group in radd_groups:
                shares[group] += residue * shares[group] / radd_total
                share_types[group] = f"{share_types[group]} with Radd"
            radd_applied = residue > 0

    if request.father and not has_children and "father" not in shares and not awl_applied:
        shares["father"] = Fraction(1, 1) - sum(shares.values(), Fraction(0, 1))
        share_types["father"] = "residuary"

    if request.father and has_children and request.sons == 0 and "father" in shares:
        share_types["father"] = "fixed and residuary"

    # Include blocked heirs in the result so the table makes exclusions explicit.
    for group in active_groups:
        if group not in shares:
            shares[group] = Fraction(0, 1)
            share_types[group] = "blocked"

    estate = Fraction(str(request.net_estate))
    rows = []
    for group in GROUP_LABELS:
        count = counts[group]
        if not count:
            continue
        group_share = shares.get(group, Fraction(0, 1))
        amount = estate * group_share
        per_person_share = group_share / count
        rows.append(
            HeirDistribution(
                heir_group=GROUP_LABELS[group],
                count=count,
                share_fraction=_fraction_label(group_share),
                percentage=float(group_share * 100),
                amount_per_person=float(estate * per_person_share),
                total_amount=float(amount),
                share_type=share_types.get(group, "blocked"),
            )
        )

    total_distributed = sum((estate * shares.get(group, Fraction(0, 1)) for group in GROUP_LABELS), Fraction(0, 1))
    undistributed = estate - total_distributed

    return WirasatResponse(
        net_estate=request.net_estate,
        heirs=rows,
        total_distributed=float(total_distributed),
        undistributed_amount=float(undistributed),
        awl_applied=awl_applied,
        radd_applied=radd_applied,
    )
