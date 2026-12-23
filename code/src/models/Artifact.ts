import { getAllSubStats, StatType } from "@/models/Stat";
import { getRandomFloat, getRandomInt } from "@/utils/random";

export const MAX_ARTIFACT_LEVEL = 20;
export const UPGRADE_STEP_LEVEL = 4;
export const INITIAL_SUB_STAT_SLOTS = 4;
export const REQUIRED_LOCKED_AFFIXES = 2;
const SUB_STAT_TIER_COUNT = 4;

/**
 * 重塑模式
 */
export enum ReshapeMode {
    normal = "normal",
    advanced = "advanced",
    decree = "decree"
}

export interface ReshapeModeOption {
    value: ReshapeMode;
    label: string;
    minLockedHits: number;
}

export const RESHAPE_MODE_OPTIONS: readonly ReshapeModeOption[] = [
    { value: ReshapeMode.normal, label: "普通重塑", minLockedHits: 2 },
    { value: ReshapeMode.advanced, label: "高阶重塑", minLockedHits: 3 },
    { value: ReshapeMode.decree, label: "谕告重塑", minLockedHits: 4 }
];

/**
 * 圣遗物类型
 *
 * 同时表示装备插槽
 *
 * 0-花, 1-毛, 2-沙, 3-杯, 4-头
 */
export enum ArtifactType {
    flower = 0,     // 花
    plume = 1,      // 毛
    sands = 2,      // 沙
    goblet = 3,     // 杯
    circlet = 4     // 头
}

export interface MainStatOption {
    mainStat: StatType;
    chance: number;
}

export interface ArtifactDataEntry {
    id: string;
    allowedMainStats: MainStatOption[];
    name: {
        zh: string;
        optionLabel: string;
        en: string;
    };
}

export interface ArtifactTypeOption {
    slot: ArtifactType;
    label: string;
}

export interface MinorAffix {
    subStat: StatType;
    /** 每次生成/强化命中的档位索引 (0-3)，首项为初始档位 */
    rollTiers: number[];
    isActive: boolean;
}

export interface UpgradeLogEntry {
    level: number;
    subStat: StatType;
    rollTier: number;
    isActivation: boolean;
}

/**
 * 圣遗物数据表
 *
 * 相关文档: https://genshin-impact.fandom.com/wiki/Artifact/Distribution
 */
const artifactData: Record<ArtifactType, ArtifactDataEntry> = {
    [ArtifactType.flower]: {
        id: "flower",
        allowedMainStats: [
            { mainStat: StatType.hpValue, chance: 1 }               // 生命值
        ],
        name: { zh: "生之花", optionLabel: "[花] 生之花", en: "Flower" }
    },
    [ArtifactType.plume]: {
        id: "plume",
        allowedMainStats: [
            { mainStat: StatType.atkValue, chance: 1 }              // 攻击力
        ],
        name: { zh: "死之羽", optionLabel: "[毛] 死之羽", en: "Plume" }
    },
    [ArtifactType.sands]: {
        id: "sands",
        allowedMainStats: [
            { mainStat: StatType.hpPercent, chance: 0.2668 },       // 生命值%
            { mainStat: StatType.atkPercent, chance: 0.2666 },      // 攻击力%
            { mainStat: StatType.defPercent, chance: 0.2666 },      // 防御力%
            { mainStat: StatType.energyRecharge, chance: 0.1 },     // 充能
            { mainStat: StatType.elementalMastery, chance: 0.1 }    // 精通
        ],
        name: { zh: "时之沙", optionLabel: "[沙] 时之沙", en: "Sands" }
    },
    [ArtifactType.goblet]: {
        id: "goblet",
        allowedMainStats: [
            { mainStat: StatType.hpPercent, chance: 0.1925 },           // 生命值%
            { mainStat: StatType.atkPercent, chance: 0.1925 },          // 攻击力%
            { mainStat: StatType.defPercent, chance: 0.19 },            // 防御力%
            { mainStat: StatType.elementalDamageBonus, chance: 0.35 },  // 属伤加成
            { mainStat: StatType.physicalDamageBonus, chance: 0.05 },   // 物伤加成
            { mainStat: StatType.elementalMastery, chance: 0.025 }      // 精通
        ],
        name: { zh: "空之杯", optionLabel: "[杯] 空之杯", en: "Goblet" }
    },
    [ArtifactType.circlet]: {
        id: "circlet",
        allowedMainStats: [
            { mainStat: StatType.hpPercent, chance: 0.22 },         // 生命值%
            { mainStat: StatType.atkPercent, chance: 0.22 },        // 攻击力%
            { mainStat: StatType.defPercent, chance: 0.22 },        // 防御力%
            { mainStat: StatType.criticalRate, chance: 0.1 },       // 暴击
            { mainStat: StatType.criticalDamage, chance: 0.1 },     // 爆伤
            { mainStat: StatType.healingBonus, chance: 0.1 },       // 治疗
            { mainStat: StatType.elementalMastery, chance: 0.04 }   // 精通
        ],
        name: { zh: "理之冠", optionLabel: "[头] 理之冠", en: "Circlet" }
    }
};

/**
 * 按权重随机抽取一个元素，末尾兜底以防止浮点误差导致返回 undefined
 */
function pickWeighted<T>(items: readonly T[], getWeight: (item: T) => number): T {
    if (items.length === 0) {
        throw new Error("Cannot pick from an empty weighted pool");
    }

    const totalWeight = items.reduce((sum, item) => sum + getWeight(item), 0);
    const threshold = getRandomFloat(0, totalWeight);

    let cumulative = 0;
    for (const item of items) {
        cumulative += getWeight(item);
        if (cumulative > threshold) {
            return item;
        }
    }

    return items[items.length - 1];
}

/**
 * 获取圣遗物部位名称
 */
export function getArtifactTypeName(slot: ArtifactType): string {
    return artifactData[slot].name.zh;
}

/**
 * 获取显示在首页下拉框中的部位选项列表
 */
export function getArtifactTypeOptions(): ArtifactTypeOption[] {
    return (Object.values(ArtifactType) as (string | ArtifactType)[])
        .filter((value): value is ArtifactType => typeof value === "number")
        .map((slot) => ({
            slot,
            label: artifactData[slot].name.optionLabel
        }));
}

/**
 * 圣遗物
 */
export class Artifact {
    /** 圣遗物类型 */
    artifactType: ArtifactType;
    /** 主词条 */
    majorAffix: StatType;
    /** 副词条槽位（固定 4 条，含初始未激活词条） */
    minorAffixes: MinorAffix[] = [];
    /** 强化过程记录（+4 / +8 / +12 / +16 / +20） */
    upgradeLogs: UpgradeLogEntry[] = [];
    /** 当前强化等级 */
    upgradeLevel: number = 0;
    /** 初始激活的副词条数量（3 或 4），用于重随强化结果时还原初始状态 */
    private initialActiveCount: number = INITIAL_SUB_STAT_SLOTS;

    private constructor(artifactType: ArtifactType) {
        this.artifactType = artifactType;
        this.majorAffix = pickWeighted(
            artifactData[artifactType].allowedMainStats,
            (option) => option.chance
        ).mainStat;
    }

    /**
     * 新建圣遗物
     * @param type 圣遗物类型
     * @param initialLevel 初始强化等级 (0-20)
     */
    static new(type: ArtifactType, initialLevel: number): Artifact {
        if (!Number.isInteger(initialLevel) || initialLevel < 0 || initialLevel > MAX_ARTIFACT_LEVEL) {
            throw new Error(`Invalid initial artifact level: ${initialLevel}`);
        }

        const artifact = new Artifact(type);
        const initialActiveCount = getRandomInt(0, 2) === 0 ? 3 : 4;
        artifact.initialActiveCount = initialActiveCount;

        for (let i = 0; i < INITIAL_SUB_STAT_SLOTS; i++) {
            const subStat = artifact.pickNewSubStat();
            artifact.minorAffixes.push({
                subStat,
                rollTiers: [getRandomInt(0, SUB_STAT_TIER_COUNT)],
                isActive: i < initialActiveCount
            });
        }

        for (let i = 0; i < initialLevel; i++) {
            artifact.upgrade();
        }

        return artifact;
    }

    /**
     * 按照权重从副词条候选池中挑选未出现的副词条
     */
    private pickNewSubStat(): StatType {
        const candidates = getAllSubStats().filter(
            (entry) =>
                entry.stat !== this.majorAffix &&
                !this.minorAffixes.some((affix) => affix.subStat === entry.stat)
        );

        return pickWeighted(candidates, (entry) => entry.weight).stat;
    }

    /**
     * 将圣遗物强化 +1 级
     * @param allowedSubStats 可选，限制本次强化随机命中的副词条范围（用于锁定重随）
     */
    upgrade(allowedSubStats?: readonly StatType[]): void {
        if (this.upgradeLevel >= MAX_ARTIFACT_LEVEL) {
            throw new Error("Artifact has already reached maximum level");
        }

        this.upgradeLevel++;

        if (this.upgradeLevel % UPGRADE_STEP_LEVEL !== 0) {
            return;
        }

        const inactiveAffix = this.minorAffixes.find((affix) => !affix.isActive);
        if (inactiveAffix !== undefined) {
            inactiveAffix.isActive = true;
            this.upgradeLogs.push({
                level: this.upgradeLevel,
                subStat: inactiveAffix.subStat,
                rollTier: inactiveAffix.rollTiers[0],
                isActivation: true
            });
            return;
        }

        const candidateAffixes =
            allowedSubStats && allowedSubStats.length > 0
                ? this.minorAffixes.filter((affix) => allowedSubStats.includes(affix.subStat))
                : this.minorAffixes;
        const pool = candidateAffixes.length > 0 ? candidateAffixes : this.minorAffixes;
        const targetIndex = getRandomInt(0, pool.length);
        const targetAffix = pool[targetIndex];
        const rollTier = getRandomInt(0, SUB_STAT_TIER_COUNT);

        targetAffix.rollTiers.push(rollTier);
        this.upgradeLogs.push({
            level: this.upgradeLevel,
            subStat: targetAffix.subStat,
            rollTier,
            isActivation: false
        });
    }

    /**
     * 是否允许重随：仅当存在至少一条副词条强化记录（而非仅有激活记录）时可用
     */
    get canReroll(): boolean {
        return this.upgradeLogs.some((entry) => !entry.isActivation);
    }

    /**
     * 保留部位、主词条、初始副词条及当前强化等级，按重塑模式重新分配强化结果
     * @param lockedSubStats 必选的两条锁定副词条
     * @param reshapeMode 重塑模式（普通至少2次 / 高阶至少3次 / 谕告至少4次命中锁定属性）
     */
    rerollUpgrades(
        lockedSubStats: readonly StatType[],
        reshapeMode: ReshapeMode = ReshapeMode.normal
    ): void {
        const validLockedSubStats = Array.from(new Set(lockedSubStats)).filter((stat) =>
            this.minorAffixes.some((affix) => affix.subStat === stat)
        );
        if (!this.canReroll || validLockedSubStats.length !== REQUIRED_LOCKED_AFFIXES) {
            return;
        }

        const modeOption =
            RESHAPE_MODE_OPTIONS.find((option) => option.value === reshapeMode) ??
            RESHAPE_MODE_OPTIONS[0];

        const targetLevel = this.upgradeLevel;
        this.upgradeLevel = 0;
        this.upgradeLogs = [];

        this.minorAffixes.forEach((affix, index) => {
            affix.rollTiers = [affix.rollTiers[0]];
            affix.isActive = index < this.initialActiveCount;
        });

        // 计算可分配的强化节点数，并将保底命中标记随机打散
        const totalNodes = Math.floor(targetLevel / UPGRADE_STEP_LEVEL);
        const activationNodes = Math.max(0, INITIAL_SUB_STAT_SLOTS - this.initialActiveCount);
        const totalRollNodes = Math.max(0, totalNodes - activationNodes);
        const requiredHits = Math.min(modeOption.minLockedHits, totalRollNodes);

        const forceLockedFlags: boolean[] = Array.from(
            { length: totalRollNodes },
            (_, index) => index < requiredHits
        );
        for (let i = forceLockedFlags.length - 1; i > 0; i--) {
            const swapIndex = getRandomInt(0, i + 1);
            [forceLockedFlags[i], forceLockedFlags[swapIndex]] = [
                forceLockedFlags[swapIndex],
                forceLockedFlags[i]
            ];
        }

        let rollNodeIndex = 0;
        for (let i = 0; i < targetLevel; i++) {
            const nextLevel = this.upgradeLevel + 1;
            const isStepLevel = nextLevel % UPGRADE_STEP_LEVEL === 0;
            const hasInactiveAffix = this.minorAffixes.some((affix) => !affix.isActive);

            if (isStepLevel && !hasInactiveAffix) {
                const forceLocked = forceLockedFlags[rollNodeIndex] ?? false;
                rollNodeIndex++;
                this.upgrade(forceLocked ? validLockedSubStats : undefined);
            } else {
                this.upgrade();
            }
        }
    }
}
