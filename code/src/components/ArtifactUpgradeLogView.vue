<script setup lang="ts">
import { computed } from "vue";
import { Artifact } from "@/models/Artifact";
import { formatStatValue, getRollTierGrade, getStatName, getSubStatValue } from "@/models/Stat";

const props = defineProps<{
  currentArtifact?: Artifact;
}>();

const upgradeLogItems = computed(() => {
  if (!props.currentArtifact) {
    return [];
  }

  return props.currentArtifact.upgradeLogs.map((entry) => {
    const value = getSubStatValue(entry.subStat, entry.rollTier);
    return {
      level: entry.level,
      statName: getStatName(entry.subStat),
      valueText: formatStatValue(entry.subStat, value),
      isActivation: entry.isActivation,
      tierGrade: getRollTierGrade(entry.rollTier),
    };
  });
});
</script>

<template>
  <section id="gs-art-log-panel" aria-label="强化记录">
    <div id="gs-art-log-header">
      <div id="gs-art-log-title">
        <span id="gs-art-log-title-diamond" aria-hidden="true">◆</span>
        <span id="gs-art-log-title-text">强化记录</span>
      </div>
      <span id="gs-art-log-count">{{ upgradeLogItems.length }} / 5</span>
    </div>

    <div v-if="upgradeLogItems.length === 0" id="gs-art-log-empty">
      <p id="gs-art-log-empty-title">暂无强化节点记录</p>
      <p id="gs-art-log-empty-hint">强化至 +4 / +8 / +12 / +16 / +20 时将在此记录词条变化</p>
    </div>

    <ul v-else id="gs-art-log-list">
      <li
        v-for="item in upgradeLogItems"
        :id="`gs-art-log-item-${item.level}`"
        :key="item.level"
      >
        <span :id="`gs-art-log-level-${item.level}`">+{{ item.level }}</span>
        <span :id="`gs-art-log-stat-${item.level}`">{{ item.statName }}</span>
        <span :id="`gs-art-log-value-${item.level}`">+{{ item.valueText }}</span>
        <span
          :id="`gs-art-log-grade-${item.level}`"
          :data-grade="item.tierGrade.toLowerCase()"
          :title="`档位：${item.tierGrade}`"
        >
          {{ item.tierGrade }}
        </span>
        <span
          :id="`gs-art-log-tag-${item.level}`"
          :data-kind="item.isActivation ? 'activate' : 'roll'"
        >
          {{ item.isActivation ? "激活" : "强化" }}
        </span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
#gs-art-log-panel {
  border-radius: var(--gi-radius-lg);
  border: 1px solid rgba(176, 130, 56, 0.48);
  background: linear-gradient(180deg, #f1e8d6 0%, #e5d8bf 100%);
  padding: 18px 16px;
  min-height: 290px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 4px 14px rgba(92, 67, 31, 0.14);
}

#gs-art-log-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(169, 120, 43, 0.28);
}

#gs-art-log-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.3;
  color: #6b4b1e;
  letter-spacing: 0.5px;
}

#gs-art-log-title-diamond {
  font-size: 11px;
  color: #c29345;
}

#gs-art-log-count {
  font-size: 12px;
  line-height: 1.2;
  color: #6b5f4b;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid rgba(169, 120, 43, 0.3);
  background: rgba(199, 148, 62, 0.12);
  font-variant-numeric: tabular-nums;
}

#gs-art-log-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 28px 12px;
}

#gs-art-log-empty-title {
  margin: 0 0 6px;
  padding: 0;
  font-size: 14px;
  color: #5c5344;
}

#gs-art-log-empty-hint {
  margin: 0;
  padding: 0;
  font-size: 12px;
  line-height: 1.6;
  color: #847a68;
}

#gs-art-log-list {
  list-style: none;
  margin: 14px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

#gs-art-log-list [id^="gs-art-log-item-"] {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) 52px 14px 38px;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 10px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.65);
  border: 1px solid rgba(169, 120, 43, 0.18);
  transition: background-color 0.18s ease, border-color 0.18s ease;
}

#gs-art-log-list [id^="gs-art-log-item-"]:hover {
  background: rgba(255, 252, 244, 0.92);
  border-color: rgba(169, 120, 43, 0.38);
}

#gs-art-log-list [id^="gs-art-log-level-"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  padding: 2px 3px;
  border-radius: 4px;
  background: rgba(199, 148, 62, 0.16);
  color: #7a521b;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

#gs-art-log-list [id^="gs-art-log-stat-"] {
  font-size: 13px;
  line-height: 1.2;
  color: var(--gi-ink);
  white-space: nowrap;
}

#gs-art-log-list [id^="gs-art-log-grade-"] {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 14px;
  font-size: 12px;
  font-weight: 800;
  line-height: 1;
  opacity: 0.62;
  user-select: none;
}

#gs-art-log-list [id^="gs-art-log-grade-"][data-grade="s"] {
  color: #c9921e;
}

#gs-art-log-list [id^="gs-art-log-grade-"][data-grade="a"] {
  color: #8c4fd9;
}

#gs-art-log-list [id^="gs-art-log-grade-"][data-grade="b"] {
  color: #2f78c4;
}

#gs-art-log-list [id^="gs-art-log-grade-"][data-grade="c"],
#gs-art-log-list [id^="gs-art-log-grade-"][data-grade="d"] {
  color: #8a8f98;
}

#gs-art-log-list [id^="gs-art-log-value-"] {
  font-size: 13px;
  font-weight: 700;
  line-height: 1.2;
  color: #9b6a1c;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

#gs-art-log-list [id^="gs-art-log-tag-"] {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 38px;
  font-size: 11px;
  line-height: 1.2;
  padding: 2px 5px;
  border-radius: 999px;
  font-weight: 600;
}

#gs-art-log-list [id^="gs-art-log-tag-"][data-kind="activate"] {
  background: rgba(47, 120, 196, 0.12);
  color: #2563a8;
  border: 1px solid rgba(47, 120, 196, 0.28);
}

#gs-art-log-list [id^="gs-art-log-tag-"][data-kind="roll"] {
  background: rgba(199, 148, 62, 0.16);
  color: #8a5e18;
  border: 1px solid rgba(199, 148, 62, 0.34);
}
</style>
