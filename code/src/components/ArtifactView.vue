<script setup lang="ts">
import { computed, ref, watch } from "vue";
import GiDropdown, { type GiDropdownOption } from "@/components/GiDropdown.vue";
import {
  Artifact,
  ArtifactType,
  getArtifactTypeName,
  REQUIRED_LOCKED_AFFIXES,
  RESHAPE_MODE_OPTIONS,
  ReshapeMode,
} from "@/models/Artifact";
import {
  formatStatValue,
  getMainStatValue,
  getRollTierGrade,
  getStatName,
  getSubStatValue,
  StatType,
} from "@/models/Stat";

interface DisplayMinorAffix {
  stat: StatType;
  valueText: string;
  isActive: boolean;
  upgradeTimes: number;
  /** 每次命中对应的档位评级数组（如 ["S", "A", "B"]） */
  tierGrades: string[];
}

const props = defineProps<{
  currentArtifact?: Artifact;
}>();

const emit = defineEmits<{
  reroll: [lockedSubStats: StatType[], reshapeMode: ReshapeMode];
  regenerate: [];
}>();

const isEmpty = computed(() => props.currentArtifact === undefined);
const canReroll = computed(() => props.currentArtifact?.canReroll ?? false);

const isRerollMode = ref(false);
const lockedSubStats = ref<StatType[]>([]);
const selectedReshapeMode = ref<ReshapeMode>(ReshapeMode.normal);

const reshapeDropdownOptions: readonly GiDropdownOption<ReshapeMode>[] =
  RESHAPE_MODE_OPTIONS.map((option) => ({
    value: option.value,
    label: option.label,
    meta: `≥${option.minLockedHits}次`,
  }));

const currentReshapeOption = computed(
  () =>
    RESHAPE_MODE_OPTIONS.find((option) => option.value === selectedReshapeMode.value) ??
    RESHAPE_MODE_OPTIONS[0]
);
const canConfirmReshape = computed(
  () => canReroll.value && lockedSubStats.value.length === REQUIRED_LOCKED_AFFIXES
);

interface AffixFlashState {
  key: number;
  kind: "gold" | "activate";
}

const flashCounter = ref(0);
const affixFlashes = ref<Partial<Record<StatType, AffixFlashState>>>({});
const majorAffixFlashKey = ref(0);

const triggerAffixFlash = (stat: StatType, kind: "gold" | "activate" = "gold") => {
  flashCounter.value += 1;
  affixFlashes.value = {
    ...affixFlashes.value,
    [stat]: { key: flashCounter.value, kind },
  };
};

const exitRerollMode = () => {
  isRerollMode.value = false;
  lockedSubStats.value = [];
};

// 监听词条激活、强化、重塑与重新生成，触发闪光特效
watch(
  () =>
    props.currentArtifact?.minorAffixes.map((affix) => ({
      stat: affix.subStat,
      isActive: affix.isActive,
      rollKey: affix.rollTiers.join(","),
    })) ?? [],
  (next, prev) => {
    if (next.length === 0) {
      affixFlashes.value = {};
      majorAffixFlashKey.value = 0;
      return;
    }
    if (!prev || prev.length === 0) {
      return;
    }

    const prevMap = new Map(prev.map((item) => [item.stat, item]));
    const isRegenerated = next.some((item) => !prevMap.has(item.stat));

    if (isRegenerated) {
      next.forEach((item) => triggerAffixFlash(item.stat, "gold"));
      return;
    }

    next.forEach((item) => {
      const old = prevMap.get(item.stat)!;
      if (!old.isActive && item.isActive) {
        triggerAffixFlash(item.stat, "activate");
      } else if (old.rollKey !== item.rollKey) {
        triggerAffixFlash(item.stat, "gold");
      }
    });
  }
);

// 监听主词条变化或圣遗物重随生成（避免主词条随机到同一属性时遗漏特效）
watch(
  () => props.currentArtifact,
  (next, prev) => {
    exitRerollMode();
    if (next && prev && next !== prev) {
      majorAffixFlashKey.value += 1;
    }
  }
);

watch(canReroll, (allowed) => {
  if (!allowed && isRerollMode.value) {
    exitRerollMode();
  }
});

const isAffixLocked = (stat: StatType): boolean => lockedSubStats.value.includes(stat);

const isAffixLockDisabled = (stat: StatType): boolean => {
  return !isAffixLocked(stat) && lockedSubStats.value.length >= REQUIRED_LOCKED_AFFIXES;
};

const toggleRerollMode = () => {
  if (!canReroll.value) {
    return;
  }
  if (isRerollMode.value) {
    exitRerollMode();
  } else {
    isRerollMode.value = true;
  }
};

const toggleAffixLock = (stat: StatType) => {
  if (!isRerollMode.value) {
    return;
  }
  if (isAffixLocked(stat)) {
    lockedSubStats.value = lockedSubStats.value.filter((item) => item !== stat);
    return;
  }
  if (lockedSubStats.value.length < REQUIRED_LOCKED_AFFIXES) {
    lockedSubStats.value = [...lockedSubStats.value, stat];
  }
};

const confirmReroll = () => {
  if (!canConfirmReshape.value) {
    return;
  }
  emit("reroll", [...lockedSubStats.value], selectedReshapeMode.value);
};

const cancelRerollMode = () => {
  exitRerollMode();
};

const artifactType = computed(() => props.currentArtifact?.artifactType);

const artifactTypeName = computed(() => {
  if (!props.currentArtifact) {
    return "";
  }
  return getArtifactTypeName(props.currentArtifact.artifactType);
});

const artifactLevelText = computed(() => {
  if (!props.currentArtifact) {
    return "";
  }
  return `+${props.currentArtifact.upgradeLevel}`;
});

const majorAffixName = computed(() => {
  if (!props.currentArtifact) {
    return "";
  }
  return getStatName(props.currentArtifact.majorAffix);
});

const majorAffixValueText = computed(() => {
  if (!props.currentArtifact) {
    return "";
  }
  const { majorAffix, upgradeLevel } = props.currentArtifact;
  const value = getMainStatValue(majorAffix, upgradeLevel);
  return `+${formatStatValue(majorAffix, value)}`;
});

const minorAffixes = computed<DisplayMinorAffix[]>(() => {
  if (!props.currentArtifact) {
    return [];
  }

  return props.currentArtifact.minorAffixes.map((affix) => {
    const totalValue = affix.rollTiers.reduce(
      (sum, tier) => sum + getSubStatValue(affix.subStat, tier),
      0
    );
    const tierGrades = affix.rollTiers.map((tier) => getRollTierGrade(tier));

    return {
      stat: affix.subStat,
      valueText: formatStatValue(affix.subStat, totalValue),
      isActive: affix.isActive,
      upgradeTimes: affix.rollTiers.length - 1,
      tierGrades,
    };
  });
});
</script>

<template>
  <!-- 空状态：保持圣遗物卡片比例与质感 -->
  <div v-show="isEmpty" id="gs-art-card-empty">
    <div id="gs-art-empty-diamond">◆</div>
    <p id="gs-art-empty-title">暂未装备圣遗物</p>
    <p id="gs-art-empty-hint">选择部位与初始等级后，点击「生成圣遗物」开始强化</p>
  </div>

  <!-- 5星圣遗物详情卡 -->
  <article v-show="!isEmpty" id="gs-art-card">
    <header id="gs-art-header">
      <div id="gs-art-header-meta">
        <div id="gs-art-title-row">
          <div id="gs-art-type-title" role="heading" aria-level="2">{{ artifactTypeName }}</div>
        </div>

        <div id="gs-art-major-affix">
          <span id="gs-art-major-affix-name">{{ majorAffixName }}</span>
          <span id="gs-art-major-affix-value">{{ majorAffixValueText }}</span>
          <span
            v-if="majorAffixFlashKey > 0"
            id="gs-art-major-affix-flash"
            :key="majorAffixFlashKey"
            aria-hidden="true"
          />
        </div>

        <div id="gs-art-rarity-stars" aria-label="五星圣遗物">
          <span
            v-for="star in 5"
            :id="`gs-art-rarity-star-${star}`"
            :key="star"
          >
            ★
          </span>
        </div>
      </div>

      <!-- 部位线稿图标（简约 SVG，贴合游戏内图标轮廓） -->
      <div id="gs-art-emblem" aria-hidden="true">
        <svg v-if="artifactType === ArtifactType.flower" id="gs-art-emblem-flower" viewBox="0 0 64 64">
          <circle id="gs-art-flower-p1" cx="32" cy="18" r="9" />
          <circle id="gs-art-flower-p2" cx="46" cy="28" r="9" />
          <circle id="gs-art-flower-p3" cx="40" cy="44" r="9" />
          <circle id="gs-art-flower-p4" cx="24" cy="44" r="9" />
          <circle id="gs-art-flower-p5" cx="18" cy="28" r="9" />
          <circle id="gs-art-flower-core" cx="32" cy="32" r="7" />
        </svg>
        <svg v-else-if="artifactType === ArtifactType.plume" id="gs-art-emblem-plume" viewBox="0 0 64 64">
          <path id="gs-art-plume-body" d="M50 10C34 12 20 26 14 48l-4 6 6-4c22-6 36-20 38-36l-4-4Z" />
          <path id="gs-art-plume-shaft" d="M16 48 46 18" />
        </svg>
        <svg v-else-if="artifactType === ArtifactType.sands" id="gs-art-emblem-sands" viewBox="0 0 64 64">
          <path id="gs-art-sands-glass" d="M18 12h28v4L35 30v4l11 14v4H18v-4l11-14v-4L18 16v-4Z" />
          <rect id="gs-art-sands-top" x="15" y="9" width="34" height="4" rx="2" />
          <rect id="gs-art-sands-bottom" x="15" y="51" width="34" height="4" rx="2" />
        </svg>
        <svg v-else-if="artifactType === ArtifactType.goblet" id="gs-art-emblem-goblet" viewBox="0 0 64 64">
          <path id="gs-art-goblet-cup" d="M20 12h24l-2 17c-1 7-5 11-10 11s-9-4-10-11l-2-17Z" />
          <path id="gs-art-goblet-handle" d="M20 18h-6c0 8 4 12 8 12M44 18h6c0 8-4 12-8 12" />
          <rect id="gs-art-goblet-stem" x="29" y="40" width="6" height="9" />
          <rect id="gs-art-goblet-base" x="21" y="49" width="22" height="4" rx="2" />
        </svg>
        <svg v-else-if="artifactType === ArtifactType.circlet" id="gs-art-emblem-circlet" viewBox="0 0 64 64">
          <path id="gs-art-circlet-crown" d="M10 46 14 22l12 10 6-16 6 16 12-10 4 24H10Z" />
          <rect id="gs-art-circlet-band" x="10" y="46" width="44" height="6" rx="2" />
        </svg>
      </div>
    </header>

    <div id="gs-art-body">
      <div id="gs-art-level-row">
        <span id="gs-art-level-badge">{{ artifactLevelText }}</span>
        <div id="gs-art-level-actions">
          <button
            id="gs-art-reroll-btn"
            type="button"
            :data-active="isRerollMode ? 'true' : 'false'"
            :disabled="!canReroll"
            :title="canReroll ? (isRerollMode ? '退出重塑模式' : '进入重塑模式') : '至少有一条副词条强化记录后才可重塑（仅有激活记录不可用）'"
            :aria-pressed="isRerollMode"
            aria-label="重塑模式"
            @click="toggleRerollMode"
          >
            <svg id="gs-art-reroll-svg" viewBox="0 0 24 24" aria-hidden="true">
              <rect id="gs-art-dice-body" x="3" y="3" width="18" height="18" rx="3.5" />
              <circle id="gs-art-dice-p1" cx="8.2" cy="8.2" r="1.45" />
              <circle id="gs-art-dice-p2" cx="15.8" cy="8.2" r="1.45" />
              <circle id="gs-art-dice-p3" cx="12" cy="12" r="1.45" />
              <circle id="gs-art-dice-p4" cx="8.2" cy="15.8" r="1.45" />
              <circle id="gs-art-dice-p5" cx="15.8" cy="15.8" r="1.45" />
            </svg>
          </button>

          <button
            id="gs-art-regen-btn"
            type="button"
            title="保持当前强化等级，重新随机生成词条"
            aria-label="保持等级重新随机词条"
            @click="emit('regenerate')"
          >
            <svg id="gs-art-regen-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path id="gs-art-regen-arc" d="M20 12a8 8 0 1 1-2.34-5.66" />
              <path id="gs-art-regen-tip" d="M20 4.5v4.5h-4.5" />
            </svg>
          </button>
        </div>
      </div>

      <ul id="gs-art-minor-list">
        <li
          v-for="(affix, affixIndex) in minorAffixes"
          :id="`gs-art-minor-item-${affixIndex}`"
          :key="affix.stat"
          :data-inactive="!affix.isActive ? 'true' : 'false'"
          :data-selectable="isRerollMode ? 'true' : 'false'"
          :data-locked="isRerollMode && isAffixLocked(affix.stat) ? 'true' : 'false'"
          :data-lock-disabled="isRerollMode && isAffixLockDisabled(affix.stat) ? 'true' : 'false'"
          @click="toggleAffixLock(affix.stat)"
        >
          <span :id="`gs-art-minor-main-${affixIndex}`">
            <span
              v-if="isRerollMode"
              :id="`gs-art-minor-lock-${affixIndex}`"
              :data-locked="isAffixLocked(affix.stat) ? 'true' : 'false'"
              aria-hidden="true"
            >
              <svg v-if="isAffixLocked(affix.stat)" :id="`gs-art-minor-lock-svg-${affixIndex}`" viewBox="0 0 16 16">
                <rect :id="`gs-art-minor-lock-rect-${affixIndex}`" x="3" y="7" width="10" height="7" rx="1.5" />
                <path :id="`gs-art-minor-lock-arc-${affixIndex}`" d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" />
              </svg>
              <svg v-else :id="`gs-art-minor-unlock-svg-${affixIndex}`" viewBox="0 0 16 16">
                <rect :id="`gs-art-minor-unlock-rect-${affixIndex}`" x="3" y="7" width="10" height="7" rx="1.5" />
                <path :id="`gs-art-minor-unlock-arc-${affixIndex}`" d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0" />
              </svg>
            </span>
            <span v-else :id="`gs-art-minor-bullet-${affixIndex}`" aria-hidden="true">
              {{ affix.isActive ? "•" : "○" }}
            </span>
            <span :id="`gs-art-minor-name-${affixIndex}`">{{ getStatName(affix.stat) }}</span>
            <span :id="`gs-art-minor-value-${affixIndex}`">+{{ affix.valueText }}</span>
            <span v-if="!affix.isActive" :id="`gs-art-minor-inactive-tag-${affixIndex}`">未激活</span>
          </span>

          <span
            :id="`gs-art-minor-grades-${affixIndex}`"
            :title="`档位评级：${affix.tierGrades.join('')}`"
          >
            <span
              v-for="(grade, gradeIndex) in affix.tierGrades"
              :id="`gs-art-minor-grade-${affixIndex}-${gradeIndex}`"
              :key="gradeIndex"
              :data-grade="grade.toLowerCase()"
            >
              {{ grade }}
            </span>
          </span>

          <span :id="`gs-art-minor-slot-${affixIndex}`">
            <span
              v-if="affix.isActive"
              :id="`gs-art-minor-badge-${affixIndex}`"
              :data-upgraded="affix.upgradeTimes > 0 ? 'true' : 'false'"
              :title="`强化命中 ${affix.upgradeTimes} 次`"
            >
              +{{ affix.upgradeTimes }}
            </span>
          </span>

          <span
            v-if="affixFlashes[affix.stat]"
            :id="`gs-art-minor-flash-${affixIndex}`"
            :key="affixFlashes[affix.stat]?.key"
            :data-kind="affixFlashes[affix.stat]?.kind"
            aria-hidden="true"
          >
            <span :id="`gs-art-minor-sparkle-${affixIndex}`">✦</span>
          </span>
        </li>
      </ul>

      <div v-if="isRerollMode" id="gs-art-reroll-bar">
        <div id="gs-art-reroll-mode-row">
          <span id="gs-art-reroll-mode-label">重塑模式</span>
          <div id="gs-art-reshape-dropdown-wrap">
            <GiDropdown
              v-model="selectedReshapeMode"
              :options="reshapeDropdownOptions"
              id-prefix="gs-art-reshape"
              aria-label="选择重塑模式"
              :is-open-reset-key="isRerollMode"
            />
          </div>
        </div>

        <p id="gs-art-reroll-hint">
          <template v-if="canConfirmReshape">
            已锁定 <strong id="gs-art-reroll-hint-count">{{ lockedSubStats.length }} / {{ REQUIRED_LOCKED_AFFIXES }}</strong> 条，{{ currentReshapeOption.label }}至少 <strong id="gs-art-reroll-hint-min">{{ currentReshapeOption.minLockedHits }}</strong> 次命中锁定属性
          </template>
          <template v-else>
            请锁定 <strong id="gs-art-reroll-hint-req">{{ REQUIRED_LOCKED_AFFIXES }}</strong> 条副词条（当前 {{ lockedSubStats.length }} / {{ REQUIRED_LOCKED_AFFIXES }}）
          </template>
        </p>

        <div id="gs-art-reroll-actions">
          <button
            id="gs-art-reroll-confirm-btn"
            type="button"
            :disabled="!canConfirmReshape"
            @click="confirmReroll"
          >
            重新分配
          </button>
          <button
            id="gs-art-reroll-cancel-btn"
            type="button"
            @click="cancelRerollMode"
          >
            退出
          </button>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
#gs-art-card {
  width: 100%;
  border-radius: var(--gi-radius-lg);
  overflow: visible;
  border: 1px solid rgba(196, 152, 74, 0.55);
  box-shadow: 0 8px 22px rgba(15, 20, 35, 0.18);
  background-color: var(--gi-parchment);
}

#gs-art-card-empty {
  width: 100%;
  min-height: 360px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 36px 24px;
  border-radius: var(--gi-radius-lg);
  background: linear-gradient(180deg, #f1e8d6 0%, #e5d8bf 100%);
  border: 1px dashed rgba(168, 122, 50, 0.54);
  box-shadow: 0 4px 14px rgba(92, 67, 31, 0.12);
  color: var(--gi-ink);
}

#gs-art-empty-diamond {
  font-size: 28px;
  color: #c29345;
  margin-bottom: 12px;
  opacity: 0.78;
}

#gs-art-empty-title {
  margin: 0 0 8px;
  padding: 0;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 0.5px;
  color: #4a4236;
}

#gs-art-empty-hint {
  margin: 0;
  padding: 0;
  font-size: 13px;
  color: #7c7260;
  line-height: 1.6;
}

/* 5星橙金色头部 */
#gs-art-header {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 18px 20px 16px;
  border-radius: calc(var(--gi-radius-lg) - 1px) calc(var(--gi-radius-lg) - 1px) 0 0;
  color: #fffaf0;
  background:
    radial-gradient(circle at 86% 24%, rgba(255, 232, 168, 0.34), transparent 46%),
    linear-gradient(128deg, var(--gi-amber-dark) 0%, var(--gi-amber-mid) 58%, var(--gi-amber-light) 100%);
  border-bottom: 2px solid rgba(255, 236, 184, 0.55);
}

#gs-art-header-meta {
  position: relative;
  z-index: 1;
  min-width: 0;
}

#gs-art-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

#gs-art-type-title {
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0.5px;
  color: #fffaf0;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
}

#gs-art-major-affix {
  position: relative;
  overflow: hidden;
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 2px 6px 4px;
  margin-left: -6px;
  border-radius: 6px;
}

#gs-art-major-affix-flash {
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  animation: gs-art-major-glow-pulse 0.72s ease-out forwards;
}

#gs-art-major-affix-flash::before {
  content: "";
  position: absolute;
  inset: -4px auto -4px -60%;
  width: 60%;
  transform: skewX(-24deg);
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 248, 212, 0.72) 50%,
    transparent 100%
  );
  animation: gs-art-shimmer-sweep 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

#gs-art-major-affix-name {
  font-size: 13px;
  line-height: 1.3;
  color: rgba(255, 244, 220, 0.85);
}

#gs-art-major-affix-value {
  font-size: 32px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: 0.5px;
  color: #fffaf0;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
}

#gs-art-rarity-stars {
  margin-top: 10px;
  display: flex;
  gap: 3px;
}

#gs-art-rarity-stars [id^="gs-art-rarity-star-"] {
  font-size: 16px;
  line-height: 1;
  color: var(--gi-star);
  text-shadow: 0 1px 3px rgba(80, 42, 0, 0.55);
}

#gs-art-emblem {
  flex: 0 0 88px;
  width: 88px;
  height: 88px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 248, 225, 0.24) 0%, rgba(255, 248, 225, 0.04) 70%);
  border: 1px solid rgba(255, 238, 196, 0.28);
}

#gs-art-emblem-flower,
#gs-art-emblem-plume,
#gs-art-emblem-sands,
#gs-art-emblem-goblet,
#gs-art-emblem-circlet {
  width: 60px;
  height: 60px;
  fill: rgba(255, 248, 230, 0.88);
  filter: drop-shadow(0 4px 8px rgba(70, 35, 0, 0.3));
}

#gs-art-flower-core {
  fill: rgba(185, 117, 50, 0.85);
}

#gs-art-plume-shaft,
#gs-art-goblet-handle {
  fill: none;
  stroke: rgba(255, 248, 230, 0.9);
  stroke-width: 3.5;
  stroke-linecap: round;
}

/* 米白羊皮纸内容区 */
#gs-art-body {
  padding: 16px 20px 18px;
  border-radius: 0 0 calc(var(--gi-radius-lg) - 1px) calc(var(--gi-radius-lg) - 1px);
  color: var(--gi-ink);
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.38) 0%, transparent 24%),
    var(--gi-parchment);
}

#gs-art-level-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(110, 96, 72, 0.22);
}

#gs-art-level-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  padding: 3px 10px;
  border-radius: 4px;
  background-color: #363d4f;
  color: #f6efe0;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.4px;
}

#gs-art-level-actions {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

#gs-art-reroll-btn,
#gs-art-regen-btn {
  width: 30px;
  height: 30px;
  margin: 0;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  border: 1px solid rgba(155, 114, 52, 0.45);
  background: rgba(255, 255, 255, 0.65);
  color: #5c431f;
  cursor: pointer;
  transition: transform 0.18s ease, background-color 0.18s ease, border-color 0.18s ease, opacity 0.18s ease;
}

#gs-art-reroll-svg,
#gs-art-regen-svg {
  width: 19px;
  height: 19px;
}

#gs-art-dice-body,
#gs-art-regen-arc,
#gs-art-regen-tip {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.85;
  stroke-linecap: round;
  stroke-linejoin: round;
}

#gs-art-dice-p1,
#gs-art-dice-p2,
#gs-art-dice-p3,
#gs-art-dice-p4,
#gs-art-dice-p5 {
  fill: currentColor;
}

#gs-art-reroll-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #d7ac5f, #ecc980);
  border-color: #a9782b;
  color: #2c2010;
  transform: rotate(15deg);
}

#gs-art-regen-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #d7ac5f, #ecc980);
  border-color: #a9782b;
  color: #2c2010;
  transform: rotate(45deg);
}

#gs-art-reroll-btn:active:not(:disabled),
#gs-art-regen-btn:active:not(:disabled) {
  transform: rotate(90deg) scale(0.94);
}

#gs-art-reroll-btn:disabled,
#gs-art-regen-btn:disabled {
  cursor: not-allowed;
  opacity: 0.35;
}

#gs-art-reroll-btn[data-active="true"] {
  background: linear-gradient(135deg, #d7ac5f, #ecc980);
  border-color: #a9782b;
  color: #2c2010;
  box-shadow: 0 0 0 2px rgba(215, 172, 95, 0.32);
}

#gs-art-minor-list {
  list-style: none;
  margin: 14px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

#gs-art-minor-list [id^="gs-art-minor-item-"] {
  position: relative;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 34px;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 6px 10px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.42);
  border: 1px solid rgba(145, 128, 96, 0.16);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.3;
  color: var(--gi-ink);
}

#gs-art-minor-list [id^="gs-art-minor-item-"][data-inactive="true"] {
  color: #847e73;
  background: rgba(130, 122, 108, 0.08);
  border-style: dashed;
  border-color: rgba(130, 122, 108, 0.28);
}

#gs-art-minor-list [id^="gs-art-minor-item-"][data-selectable="true"] {
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease, opacity 0.16s ease;
}

#gs-art-minor-list [id^="gs-art-minor-item-"][data-selectable="true"]:hover:not([data-lock-disabled="true"]) {
  border-color: rgba(180, 130, 52, 0.55);
  background: rgba(255, 250, 236, 0.78);
}

#gs-art-minor-list [id^="gs-art-minor-item-"][data-locked="true"] {
  border-color: #c7943e;
  background: rgba(235, 198, 120, 0.24);
  box-shadow: 0 0 0 1px rgba(199, 148, 62, 0.28) inset;
}

#gs-art-minor-list [id^="gs-art-minor-item-"][data-lock-disabled="true"] {
  cursor: not-allowed;
  opacity: 0.58;
}

#gs-art-minor-list [id^="gs-art-minor-main-"] {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

#gs-art-minor-list [id^="gs-art-minor-bullet-"] {
  color: #b48a45;
  font-size: 16px;
  line-height: 1;
}

#gs-art-minor-list [id^="gs-art-minor-item-"][data-inactive="true"] [id^="gs-art-minor-bullet-"] {
  color: #9e9688;
}

#gs-art-minor-list [id^="gs-art-minor-lock-"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  color: #9e9688;
}

#gs-art-minor-list [id^="gs-art-minor-lock-"][data-locked="true"] {
  color: #b4781f;
}

#gs-art-minor-list [id^="gs-art-minor-lock-svg-"],
#gs-art-minor-list [id^="gs-art-minor-unlock-svg-"] {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

#gs-art-minor-list [id^="gs-art-minor-lock-rect-"] {
  fill: currentColor;
}

#gs-art-minor-list [id^="gs-art-minor-value-"] {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

#gs-art-minor-list [id^="gs-art-minor-inactive-tag-"] {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(130, 122, 108, 0.16);
  color: #777064;
  margin-left: 2px;
}

#gs-art-minor-list [id^="gs-art-minor-grades-"] {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 1px;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 800;
  line-height: 1;
  opacity: 0.58;
  user-select: none;
}

#gs-art-minor-list [id^="gs-art-minor-item-"][data-inactive="true"] [id^="gs-art-minor-grades-"] {
  opacity: 0.36;
}

#gs-art-minor-list [id^="gs-art-minor-grade-"] {
  display: inline-block;
}

#gs-art-minor-list [id^="gs-art-minor-grade-"][data-grade="s"] {
  color: #c9921e;
}

#gs-art-minor-list [id^="gs-art-minor-grade-"][data-grade="a"] {
  color: #8c4fd9;
}

#gs-art-minor-list [id^="gs-art-minor-grade-"][data-grade="b"] {
  color: #2f78c4;
}

#gs-art-minor-list [id^="gs-art-minor-grade-"][data-grade="c"],
#gs-art-minor-list [id^="gs-art-minor-grade-"][data-grade="d"] {
  color: #8a8f98;
}

#gs-art-minor-list [id^="gs-art-minor-slot-"] {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  min-width: 34px;
}

#gs-art-minor-list [id^="gs-art-minor-badge-"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  min-width: 28px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(58, 66, 86, 0.1);
  color: #5b6270;
  font-variant-numeric: tabular-nums;
}

#gs-art-minor-list [id^="gs-art-minor-badge-"][data-upgraded="true"] {
  background: linear-gradient(135deg, #c7943e, #e0b45c);
  color: #fffdf7;
  box-shadow: 0 1px 3px rgba(130, 84, 18, 0.35);
}

#gs-art-minor-list [id^="gs-art-minor-flash-"] {
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  animation: gs-art-glow-pulse 0.72s ease-out forwards;
}

#gs-art-minor-list [id^="gs-art-minor-flash-"]::before {
  content: "";
  position: absolute;
  inset: -4px auto -4px -55%;
  width: 55%;
  transform: skewX(-24deg);
  animation: gs-art-shimmer-sweep 0.68s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

#gs-art-minor-list [id^="gs-art-minor-flash-"][data-kind="gold"] {
  box-shadow: 0 0 0 1.5px rgba(232, 180, 74, 0.85) inset, 0 0 12px rgba(242, 198, 98, 0.45);
}

#gs-art-minor-list [id^="gs-art-minor-flash-"][data-kind="gold"]::before {
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 244, 196, 0.88) 50%,
    transparent 100%
  );
}

#gs-art-minor-list [id^="gs-art-minor-flash-"][data-kind="activate"] {
  box-shadow: 0 0 0 1.5px rgba(102, 168, 255, 0.85) inset, 0 0 12px rgba(114, 179, 255, 0.42);
}

#gs-art-minor-list [id^="gs-art-minor-flash-"][data-kind="activate"]::before {
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(208, 232, 255, 0.9) 50%,
    transparent 100%
  );
}

#gs-art-minor-list [id^="gs-art-minor-sparkle-"] {
  position: absolute;
  top: 50%;
  right: 44px;
  font-size: 13px;
  line-height: 1;
  color: #fff8d6;
  text-shadow: 0 0 8px rgba(235, 176, 62, 0.95);
  animation: gs-art-sparkle-pop 0.68s ease-out forwards;
}

#gs-art-minor-list [id^="gs-art-minor-flash-"][data-kind="activate"] [id^="gs-art-minor-sparkle-"] {
  color: #eef6ff;
  text-shadow: 0 0 8px rgba(96, 162, 255, 0.95);
}

/* 重塑模式操作栏 */
#gs-art-reroll-bar {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(199, 148, 62, 0.12);
  border: 1px solid rgba(199, 148, 62, 0.36);
}

#gs-art-reroll-mode-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

#gs-art-reroll-mode-label {
  font-size: 12px;
  font-weight: 600;
  color: #5c431f;
}

#gs-art-reshape-dropdown-wrap {
  width: 152px;
}

#gs-art-reroll-hint {
  margin: 0 0 8px;
  padding: 0;
  font-size: 12px;
  color: #5c431f;
  line-height: 1.5;
}

#gs-art-reroll-hint-count,
#gs-art-reroll-hint-min,
#gs-art-reroll-hint-req {
  font-weight: 700;
}

#gs-art-reroll-actions {
  display: flex;
  gap: 8px;
}

#gs-art-reroll-confirm-btn,
#gs-art-reroll-cancel-btn {
  height: 32px;
  margin: 0;
  padding: 0 14px;
  border-radius: 999px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  border: 1px solid transparent;
  transition: background-color 0.16s ease, border-color 0.16s ease, opacity 0.16s ease;
}

#gs-art-reroll-confirm-btn:disabled,
#gs-art-reroll-cancel-btn:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

#gs-art-reroll-confirm-btn {
  background: linear-gradient(135deg, #c79a4e 0%, #e0b96e 100%);
  color: #2b2112;
  border-color: rgba(169, 120, 43, 0.65);
}

#gs-art-reroll-confirm-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #d5a95c 0%, #ecc67d 100%);
}

#gs-art-reroll-cancel-btn {
  background: rgba(54, 61, 79, 0.1);
  color: #343b4a;
  border-color: rgba(54, 61, 79, 0.25);
}

#gs-art-reroll-cancel-btn:hover:not(:disabled) {
  background: rgba(54, 61, 79, 0.18);
}

@keyframes gs-art-shimmer-sweep {
  0% {
    left: -55%;
    opacity: 0.2;
  }
  30% {
    opacity: 1;
  }
  100% {
    left: 120%;
    opacity: 0;
  }
}

@keyframes gs-art-glow-pulse {
  0% {
    opacity: 1;
    background-color: rgba(255, 232, 158, 0.28);
  }
  100% {
    opacity: 0;
    background-color: transparent;
  }
}

@keyframes gs-art-major-glow-pulse {
  0% {
    opacity: 1;
    background-color: rgba(255, 242, 186, 0.24);
  }
  100% {
    opacity: 0;
    background-color: transparent;
  }
}

@keyframes gs-art-sparkle-pop {
  0% {
    opacity: 0;
    transform: translateY(-50%) scale(0.4) rotate(0deg);
  }
  32% {
    opacity: 1;
    transform: translateY(-50%) scale(1.25) rotate(25deg);
  }
  100% {
    opacity: 0;
    transform: translateY(-50%) scale(0.6) rotate(70deg);
  }
}
</style>
