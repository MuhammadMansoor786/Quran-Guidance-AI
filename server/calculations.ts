export const GOLD_NISAB_GRAMS = 87.48;
export const SILVER_NISAB_GRAMS = 612.36;
export const ZAKAT_RATE = 0.025;

export interface ZakatUshrInput {
  mode: 'zakat' | 'ushr';
  cash?: number;
  gold_value?: number;
  silver_value?: number;
  business_inventory?: number;
  investments?: number;
  liabilities?: number;
  nisab_standard?: 'silver' | 'gold';
  current_nisab_threshold?: number | null;
  gold_rate_per_gram?: number | null;
  silver_rate_per_gram?: number | null;
  crop_name?: string | null;
  crop_value?: number | null;
  crop_weight?: number | null;
  crop_unit?: string | null;
  irrigation_type?: 'rain_fed' | 'irrigated' | null;
}

export function calculateZakat(payload: ZakatUshrInput) {
  const cash = Number(payload.cash ?? 0);
  const gold_value = Number(payload.gold_value ?? 0);
  const silver_value = Number(payload.silver_value ?? 0);
  const business_inventory = Number(payload.business_inventory ?? 0);
  const investments = Number(payload.investments ?? 0);
  const liabilities = Number(payload.liabilities ?? 0);
  const nisab_standard = payload.nisab_standard === 'gold' ? 'gold' : 'silver';

  const values = [cash, gold_value, silver_value, business_inventory, investments, liabilities];
  if (values.some((v) => !Number.isFinite(v) || v < 0)) {
    throw new Error('Asset and liability amounts must be valid non-negative numbers.');
  }

  const asset_breakdown = {
    cash,
    gold_value,
    silver_value,
    business_inventory,
    investments,
  };

  const total_assets = cash + gold_value + silver_value + business_inventory + investments;
  const net_wealth = total_assets - liabilities;

  let nisab_threshold: number;
  if (payload.current_nisab_threshold !== undefined && payload.current_nisab_threshold !== null) {
    nisab_threshold = Number(payload.current_nisab_threshold);
    if (!Number.isFinite(nisab_threshold) || nisab_threshold <= 0) {
      throw new Error('current_nisab_threshold must be a positive number.');
    }
  } else if (nisab_standard === 'silver') {
    const rate = Number(payload.silver_rate_per_gram);
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new Error('A silver rate is required to calculate silver Nisab.');
    }
    nisab_threshold = SILVER_NISAB_GRAMS * rate;
  } else {
    const rate = Number(payload.gold_rate_per_gram);
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new Error('A gold rate is required to calculate gold Nisab.');
    }
    nisab_threshold = GOLD_NISAB_GRAMS * rate;
  }

  const nisab_reached = net_wealth >= nisab_threshold;

  return {
    mode: 'zakat' as const,
    total_assets,
    liabilities,
    net_wealth,
    nisab_standard,
    nisab_threshold,
    nisab_reached,
    zakat_rate: ZAKAT_RATE,
    zakat_due: nisab_reached ? net_wealth * ZAKAT_RATE : 0,
    asset_breakdown,
  };
}

export function calculateUshr(payload: ZakatUshrInput) {
  const irrigation_type = payload.irrigation_type;
  if (irrigation_type !== 'rain_fed' && irrigation_type !== 'irrigated') {
    throw new Error('irrigation_type is required for an Ushr calculation.');
  }
  const hasValue = payload.crop_value !== undefined && payload.crop_value !== null;
  const hasWeight = payload.crop_weight !== undefined && payload.crop_weight !== null;
  if (!hasValue && !hasWeight) {
    throw new Error('Provide crop_value, crop_weight, or both.');
  }

  const crop_value = hasValue ? Number(payload.crop_value) : null;
  const crop_weight = hasWeight ? Number(payload.crop_weight) : null;
  if (crop_value !== null && (!Number.isFinite(crop_value) || crop_value < 0)) {
    throw new Error('crop_value must be a non-negative number.');
  }
  if (crop_weight !== null && (!Number.isFinite(crop_weight) || crop_weight < 0)) {
    throw new Error('crop_weight must be a non-negative number.');
  }

  const ushr_rate = irrigation_type === 'rain_fed' ? 0.1 : 0.05;
  const ushr_due_value = crop_value !== null ? crop_value * ushr_rate : null;
  const ushr_due_weight = crop_weight !== null ? crop_weight * ushr_rate : null;

  return {
    mode: 'ushr' as const,
    crop_name: payload.crop_name ?? null,
    crop_value,
    crop_weight,
    crop_unit: payload.crop_unit ?? null,
    irrigation_type,
    ushr_rate,
    ushr_due_value,
    ushr_due_weight,
    breakdown: {
      crop_value,
      crop_weight,
      crop_unit: payload.crop_unit ?? null,
      rate: ushr_rate,
      ushr_due_value,
      ushr_due_weight,
    },
  };
}

// Exact BigInt rational Fraction class matching Python's fractions.Fraction for Sunni Wirasat
function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

class Fraction {
  readonly num: bigint;
  readonly den: bigint;

  constructor(num: bigint | number, den: bigint | number = 1n) {
    let n = typeof num === 'bigint' ? num : BigInt(Math.trunc(num));
    let d = typeof den === 'bigint' ? den : BigInt(Math.trunc(den));
    if (d === 0n) throw new Error('Division by zero in Fraction.');
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d);
    this.num = n / g;
    this.den = d / g;
  }

  static fromNumber(value: number): Fraction {
    const str = String(value);
    if (!str.includes('.') && !str.includes('e') && !str.includes('E')) {
      return new Fraction(BigInt(str), 1n);
    }
    const normalized = value.toFixed(6).replace(/\.?0+$/, '');
    const dot = normalized.indexOf('.');
    if (dot === -1) return new Fraction(BigInt(normalized), 1n);
    const decimals = normalized.length - dot - 1;
    const scale = 10n ** BigInt(decimals);
    return new Fraction(BigInt(normalized.replace('.', '')), scale);
  }

  add(other: Fraction): Fraction {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  sub(other: Fraction): Fraction {
    return new Fraction(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  mul(other: Fraction): Fraction {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  div(other: Fraction): Fraction {
    return new Fraction(this.num * other.den, this.den * other.num);
  }

  gt(other: Fraction): boolean {
    return this.num * other.den > other.num * this.den;
  }

  lt(other: Fraction): boolean {
    return this.num * other.den < other.num * this.den;
  }

  toNumber(): number {
    // High-precision decimal conversion
    const SCALE = 1000000000n;
    const scaled = (this.num * SCALE) / this.den;
    return Number(scaled) / Number(SCALE);
  }

  toLabel(): string {
    return `${this.num.toString()}/${this.den.toString()}`;
  }
}

export interface WirasatInput {
  net_estate: number;
  husband?: number;
  wives?: number;
  sons?: number;
  daughters?: number;
  father?: number;
  mother?: number;
  full_brothers?: number;
  full_sisters?: number;
}

const GROUP_ORDER = [
  'husband',
  'wives',
  'mother',
  'father',
  'sons',
  'daughters',
  'brothers',
  'sisters',
] as const;

type HeirGroupKey = (typeof GROUP_ORDER)[number];

const GROUP_LABELS: Record<HeirGroupKey, string> = {
  husband: 'Husband',
  wives: 'Wives (shared)',
  mother: 'Mother',
  father: 'Father',
  sons: 'Sons (shared 2:1)',
  daughters: 'Daughters (shared 2:1)',
  brothers: 'Full brothers (shared 2:1)',
  sisters: 'Full sisters',
};

const SPOUSE_GROUPS = new Set<HeirGroupKey>(['husband', 'wives']);

export function calculateWirasat(input: WirasatInput) {
  const net_estate = Number(input.net_estate);
  const husband = Number(input.husband ?? 0);
  const wives = Number(input.wives ?? 0);
  const sons = Number(input.sons ?? 0);
  const daughters = Number(input.daughters ?? 0);
  const father = Number(input.father ?? 0);
  const mother = Number(input.mother ?? 0);
  const full_brothers = Number(input.full_brothers ?? 0);
  const full_sisters = Number(input.full_sisters ?? 0);

  if (!Number.isFinite(net_estate) || net_estate < 0) {
    throw new Error('net_estate must be a non-negative number.');
  }
  const intChecks = [husband, wives, sons, daughters, father, mother, full_brothers, full_sisters];
  if (intChecks.some((c) => !Number.isInteger(c) || c < 0)) {
    throw new Error('Heir counts must be non-negative integers.');
  }
  if (husband > 1 || wives > 4 || father > 1 || mother > 1) {
    throw new Error('Invalid heir count supplied.');
  }
  if (husband > 0 && wives > 0) {
    throw new Error('A deceased person cannot have both a surviving husband and wives.');
  }

  const counts: Record<HeirGroupKey, number> = {
    husband,
    wives,
    mother,
    father,
    sons,
    daughters,
    brothers: full_brothers,
    sisters: full_sisters,
  };

  const activeGroups = GROUP_ORDER.filter((g) => counts[g] > 0);
  let shares: Partial<Record<HeirGroupKey, Fraction>> = {};
  const shareTypes: Partial<Record<HeirGroupKey, string>> = {};
  const hasChildren = sons > 0 || daughters > 0;
  const siblingCount = full_brothers + full_sisters;

  if (husband) {
    shares.husband = hasChildren ? new Fraction(1, 4) : new Fraction(1, 2);
    shareTypes.husband = 'fixed';
  }
  if (wives) {
    shares.wives = hasChildren ? new Fraction(1, 8) : new Fraction(1, 4);
    shareTypes.wives = 'fixed';
  }
  if (mother) {
    shares.mother = hasChildren || siblingCount >= 2 ? new Fraction(1, 6) : new Fraction(1, 3);
    shareTypes.mother = 'fixed';
  }
  if (father && hasChildren) {
    shares.father = new Fraction(1, 6);
    shareTypes.father = 'fixed';
  }
  if (sons === 0 && daughters > 0) {
    shares.daughters = daughters === 1 ? new Fraction(1, 2) : new Fraction(2, 3);
    shareTypes.daughters = 'fixed';
  }

  const siblingsBlocked = hasChildren || father === 1;
  if (!siblingsBlocked && full_brothers === 0 && full_sisters > 0) {
    shares.sisters = full_sisters === 1 ? new Fraction(1, 2) : new Fraction(2, 3);
    shareTypes.sisters = 'fixed';
  }

  const sumShares = (map: Partial<Record<HeirGroupKey, Fraction>>): Fraction =>
    GROUP_ORDER.reduce((acc, g) => (map[g] ? acc.add(map[g]!) : acc), new Fraction(0, 1));

  let fixedTotal = sumShares(shares);
  const ONE = new Fraction(1, 1);
  const ZERO = new Fraction(0, 1);
  const awl_applied = fixedTotal.gt(ONE);
  let radd_applied = false;

  if (awl_applied) {
    const adjusted: Partial<Record<HeirGroupKey, Fraction>> = {};
    for (const g of GROUP_ORDER) {
      if (shares[g]) {
        adjusted[g] = shares[g]!.div(fixedTotal);
        shareTypes[g] = 'fixed (Awl-adjusted)';
      }
    }
    shares = adjusted;
    fixedTotal = ONE;
  }

  const asabahWeights: Partial<Record<HeirGroupKey, number>> = {};
  if (!awl_applied) {
    if (sons > 0) {
      asabahWeights.sons = sons * 2;
      if (daughters > 0) asabahWeights.daughters = daughters;
    } else if (father && daughters > 0) {
      asabahWeights.father = 1;
    } else if (father && !hasChildren) {
      asabahWeights.father = 1;
    } else if (!hasChildren && !father && full_brothers > 0) {
      asabahWeights.brothers = full_brothers * 2;
      if (full_sisters > 0) asabahWeights.sisters = full_sisters;
    }
  }

  const asabahKeys = GROUP_ORDER.filter((g) => (asabahWeights[g] ?? 0) > 0);
  if (asabahKeys.length > 0) {
    const residue = ONE.sub(fixedTotal);
    const weightTotal = asabahKeys.reduce((acc, g) => acc + (asabahWeights[g] ?? 0), 0);
    for (const g of asabahKeys) {
      const existing = shares[g] ?? ZERO;
      shares[g] = existing.add(residue.mul(new Fraction(asabahWeights[g]!, weightTotal)));
      shareTypes[g] = shareTypes[g] ? 'fixed and residuary' : 'residuary';
    }
  } else if (fixedTotal.lt(ONE)) {
    const raddGroups = GROUP_ORDER.filter(
      (g) => !SPOUSE_GROUPS.has(g) && shares[g] && shares[g]!.gt(ZERO)
    );
    const raddTotal = raddGroups.reduce((acc, g) => acc.add(shares[g]!), ZERO);
    if (raddTotal.gt(ZERO)) {
      const residue = ONE.sub(fixedTotal);
      for (const g of raddGroups) {
        shares[g] = shares[g]!.add(residue.mul(shares[g]!).div(raddTotal));
        shareTypes[g] = `${shareTypes[g]} with Radd`;
      }
      radd_applied = residue.gt(ZERO);
    }
  }

  if (father && !hasChildren && !shares.father && !awl_applied) {
    shares.father = ONE.sub(sumShares(shares));
    shareTypes.father = 'residuary';
  }
  if (father && hasChildren && sons === 0 && shares.father) {
    shareTypes.father = 'fixed and residuary';
  }

  for (const g of activeGroups) {
    if (!shares[g]) {
      shares[g] = ZERO;
      shareTypes[g] = 'blocked';
    }
  }

  const estate = Fraction.fromNumber(net_estate);
  const heirs = activeGroups.map((g) => {
    const count = counts[g];
    const groupShare = shares[g] ?? ZERO;
    const amount = estate.mul(groupShare);
    const perPerson = groupShare.div(new Fraction(count, 1));
    return {
      heir_group: GROUP_LABELS[g],
      count,
      share_fraction: groupShare.toLabel(),
      percentage: groupShare.mul(new Fraction(100, 1)).toNumber(),
      amount_per_person: estate.mul(perPerson).toNumber(),
      total_amount: amount.toNumber(),
      share_type: shareTypes[g] ?? 'blocked',
    };
  });

  const totalDistributedFrac = GROUP_ORDER.reduce(
    (acc, g) => acc.add(estate.mul(shares[g] ?? ZERO)),
    ZERO
  );
  const undistributedFrac = estate.sub(totalDistributedFrac);

  return {
    net_estate,
    heirs,
    total_distributed: totalDistributedFrac.toNumber(),
    undistributed_amount: undistributedFrac.toNumber(),
    awl_applied,
    radd_applied,
  };
}
