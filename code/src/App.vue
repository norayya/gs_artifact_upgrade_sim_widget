<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { disableBodyScroll, enableBodyScroll } from "body-scroll-lock";
import ArtifactView from "@/components/ArtifactView.vue";
import ArtifactUpgradeLogView from "@/components/ArtifactUpgradeLogView.vue";
import GiDropdown, { type GiDropdownOption } from "@/components/GiDropdown.vue";
import updateLogData from "@/data/updateLog.json";
import {
  Artifact,
  ArtifactType,
  getArtifactTypeOptions,
  MAX_ARTIFACT_LEVEL,
  ReshapeMode,
} from "@/models/Artifact";
import type { StatType } from "@/models/Stat";

interface UpdateLogEntry {
  version: string;
  date: string;
  changes: string[];
}

const updateLogEntries = updateLogData as UpdateLogEntry[];
const currentVersion = updateLogEntries[0]?.version ?? "r4";

// 当前圣遗物
const currentArtifact = ref<Artifact | undefined>();

// 初始化圣遗物强化等级（档位：+0 / +4 / +8 / +12 / +16 / +20）
const INITIAL_LEVEL_OPTIONS: readonly GiDropdownOption<number>[] = [0, 4, 8, 12, 16, 20].map(
  (level) => ({ value: level, label: `+${level}` })
);
const initialLevel = ref<number>(0);

// 初始化圣遗物类型选项（静态数据，无需 ref）
const artifactTypeOptions: readonly GiDropdownOption<ArtifactType>[] =
  getArtifactTypeOptions().map((option) => ({
    value: option.slot,
    label: option.label,
  }));

// 当前选择的圣遗物部位
const selectedSlot = ref<ArtifactType>(ArtifactType.flower);

// 是否显示更新日志弹窗
const isUpdateLogVisible = ref(false);
const updateLogModalRef = ref<HTMLElement | null>(null);

// 按钮显示与禁用状态
const hasArtifact = computed(() => currentArtifact.value !== undefined);
const isUpgradeDisabled = computed(() => {
  return currentArtifact.value !== undefined && currentArtifact.value.upgradeLevel >= MAX_ARTIFACT_LEVEL;
});

// 生成圣遗物（直接按所选档位强化至 +0 / +4 / +8 / +12 / +16 / +20）
const handleGenerateClick = () => {
  currentArtifact.value = Artifact.new(selectedSlot.value, initialLevel.value);
};

// 强化圣遗物
const handleUpgradeClick = () => {
  currentArtifact.value?.upgrade();
};

// 重塑模式下重新分配强化结果（必选 2 条锁定副词条，按所选重塑模式保底）
const handleRerollClick = (lockedSubStats: StatType[], reshapeMode: ReshapeMode) => {
  currentArtifact.value?.rerollUpgrades(lockedSubStats, reshapeMode);
};

// 保持部位与当前强化等级，重新随机生成圣遗物词条
const handleRegenerateClick = () => {
  if (!currentArtifact.value) {
    return;
  }
  const { artifactType, upgradeLevel } = currentArtifact.value;
  currentArtifact.value = Artifact.new(artifactType, upgradeLevel);
};

// 移除圣遗物
const handleClearClick = () => {
  currentArtifact.value = undefined;
};

// 打开 / 关闭更新日志弹窗
const openUpdateLog = () => {
  isUpdateLogVisible.value = true;
};

const closeUpdateLog = () => {
  isUpdateLogVisible.value = false;
};

// 锁定 / 恢复背景滚动
watch(isUpdateLogVisible, (visible) => {
  const target = updateLogModalRef.value;
  if (!target) {
    return;
  }
  if (visible) {
    disableBodyScroll(target);
  } else {
    enableBodyScroll(target);
  }
});

onBeforeUnmount(() => {
  if (updateLogModalRef.value) {
    enableBodyScroll(updateLogModalRef.value);
  }
});
</script>

<template>
  <main id="gs-art-root">
    <header id="gs-art-topbar">
      <div id="gs-art-brand-group">
        <span id="gs-art-brand-ornament" aria-hidden="true">✦</span>
        <div id="gs-art-brand-text">
          <div id="gs-art-title" role="heading" aria-level="1">圣遗物强化</div>
        </div>
      </div>

      <button id="gs-art-version-btn" type="button" @click="openUpdateLog">
        ver: {{ currentVersion }}
      </button>
    </header>

    <div id="gs-art-workspace-grid">
      <!-- 左侧：圣遗物详情卡片 + 操作控制台 -->
      <div id="gs-art-artifact-column">
        <ArtifactView
          :current-artifact="currentArtifact"
          @reroll="handleRerollClick"
          @regenerate="handleRegenerateClick"
        />

        <section id="gs-art-control-panel" aria-label="强化操作">
          <div v-if="!hasArtifact" id="gs-art-control-fields">
            <div id="gs-art-init-level-field">
              <span id="gs-art-init-level-label">初始等级</span>
              <GiDropdown
                v-model="initialLevel"
                :options="INITIAL_LEVEL_OPTIONS"
                id-prefix="gs-art-init-level"
                aria-label="选择初始等级"
              />
            </div>

            <div id="gs-art-init-slot-field">
              <span id="gs-art-init-slot-label">选择部位</span>
              <GiDropdown
                v-model="selectedSlot"
                :options="artifactTypeOptions"
                id-prefix="gs-art-init-slot"
                aria-label="选择圣遗物部位"
              />
            </div>
          </div>

          <div id="gs-art-action-row">
            <button
              v-if="!hasArtifact"
              id="gs-art-generate-btn"
              type="button"
              @click="handleGenerateClick"
            >
              <span id="gs-art-generate-btn-dot" aria-hidden="true">●</span>
              生成圣遗物
            </button>

            <template v-else>
              <button
                id="gs-art-upgrade-btn"
                type="button"
                :disabled="isUpgradeDisabled"
                @click="handleUpgradeClick"
              >
                <span id="gs-art-upgrade-btn-dot" aria-hidden="true">◆</span>
                强化圣遗物
              </button>

              <button
                id="gs-art-clear-btn"
                type="button"
                @click="handleClearClick"
              >
                移除圣遗物
              </button>
            </template>
          </div>
        </section>
      </div>

      <!-- 右侧：强化节点记录 -->
      <aside id="gs-art-log-column">
        <ArtifactUpgradeLogView :current-artifact="currentArtifact" />
      </aside>
    </div>

    <!-- 更新日志弹窗（数据来源：src/data/updateLog.json） -->
    <div v-show="isUpdateLogVisible" id="gs-art-modal-backdrop" @click.self="closeUpdateLog">
      <div id="gs-art-update-log-window" ref="updateLogModalRef" role="dialog" aria-modal="true">
        <div id="gs-art-update-log-wrapper">
          <div id="gs-art-update-log-heading-wrap">
            <span id="gs-art-update-log-diamond" aria-hidden="true">◆</span>
            <div id="gs-art-update-log-heading" role="heading" aria-level="2">更新日志</div>
          </div>

          <div id="gs-art-update-log-content">
            <section
              v-for="entry in updateLogEntries"
              :id="`gs-art-release-${entry.version}`"
              :key="entry.version"
              :data-last="entry.version === updateLogEntries[updateLogEntries.length - 1]?.version ? 'true' : 'false'"
            >
              <div :id="`gs-art-release-meta-${entry.version}`">
                <div :id="`gs-art-release-ver-${entry.version}`" role="heading" aria-level="3">{{ entry.version }}</div>
                <time :id="`gs-art-release-date-${entry.version}`">{{ entry.date }}</time>
              </div>
              <ol :id="`gs-art-release-list-${entry.version}`">
                <li
                  v-for="(change, index) in entry.changes"
                  :id="`gs-art-release-change-${entry.version}-${index}`"
                  :key="index"
                >
                  {{ change }}
                </li>
              </ol>
            </section>
          </div>
        </div>

        <div id="gs-art-modal-actions">
          <button
            id="gs-art-update-log-close-btn"
            type="button"
            @click="closeUpdateLog"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
#gs-art-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 12px;
  margin-bottom: 16px;
  border-bottom: 1px solid rgba(155, 114, 52, 0.35);
}

#gs-art-brand-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

#gs-art-brand-ornament {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 16px;
  color: #9b6a24;
  border: 1px solid rgba(155, 114, 52, 0.45);
  background: rgba(211, 188, 142, 0.2);
}

#gs-art-title {
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.25;
  color: #2f3542;
  letter-spacing: 0.6px;
}

#gs-art-version-btn {
  cursor: pointer;
  margin: 0;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(155, 114, 52, 0.42);
  background: var(--gi-parchment);
  color: #5c431f;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  transition: background-color 0.18s ease, border-color 0.18s ease;
}

#gs-art-version-btn:hover {
  background: #e3d7c0;
  border-color: #9b6a24;
}

#gs-art-workspace-grid {
  display: grid;
  grid-template-columns: minmax(300px, 400px) minmax(260px, 340px);
  gap: 16px;
  align-items: start;
}

#gs-art-artifact-column {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

#gs-art-control-panel {
  position: relative;
  overflow: visible;
  border-radius: var(--gi-radius-lg);
  border: 1px solid rgba(176, 130, 56, 0.48);
  background: linear-gradient(180deg, #f1e8d6 0%, #e5d8bf 100%);
  padding: 16px 18px;
  box-shadow: 0 4px 14px rgba(92, 67, 31, 0.14);
}

#gs-art-control-fields {
  display: grid;
  grid-template-columns: 1fr 1.45fr;
  gap: 12px;
  margin-bottom: 16px;
}

#gs-art-init-level-field,
#gs-art-init-slot-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
}

#gs-art-init-level-label,
#gs-art-init-slot-label {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
  color: #6b5f4b;
}

#gs-art-action-row {
  display: flex;
  flex-wrap: nowrap;
  gap: 10px;
}

#gs-art-generate-btn,
#gs-art-upgrade-btn,
#gs-art-clear-btn,
#gs-art-update-log-close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 40px;
  margin: 0;
  padding: 0 18px;
  white-space: nowrap;
  border-radius: 999px;
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.4px;
  cursor: pointer;
  border: 1px solid transparent;
  transition: transform 0.12s ease, background-color 0.18s ease, border-color 0.18s ease, opacity 0.18s ease;
}

#gs-art-generate-btn:active:not(:disabled),
#gs-art-upgrade-btn:active:not(:disabled),
#gs-art-clear-btn:active:not(:disabled),
#gs-art-update-log-close-btn:active:not(:disabled) {
  transform: translateY(1px);
}

#gs-art-generate-btn:disabled,
#gs-art-upgrade-btn:disabled,
#gs-art-clear-btn:disabled,
#gs-art-update-log-close-btn:disabled {
  cursor: not-allowed;
  opacity: 0.42;
}

#gs-art-generate-btn-dot,
#gs-art-upgrade-btn-dot {
  font-size: 10px;
  opacity: 0.9;
}

#gs-art-generate-btn {
  background: linear-gradient(180deg, #fffdf8 0%, #f2e8d4 100%);
  color: var(--gi-ink);
  border-color: rgba(169, 120, 43, 0.5);
  box-shadow: 0 1px 3px rgba(92, 67, 31, 0.12);
}

#gs-art-generate-btn:hover:not(:disabled) {
  background: linear-gradient(180deg, #ffffff 0%, #f7efde 100%);
  border-color: #b47d28;
}

#gs-art-upgrade-btn {
  background: linear-gradient(135deg, #c79a4e 0%, #e0b96e 100%);
  color: #2b2112;
  border-color: rgba(169, 120, 43, 0.58);
}

#gs-art-upgrade-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #d5a95c 0%, #ecc67d 100%);
}

#gs-art-clear-btn {
  background: rgba(84, 76, 62, 0.1);
  color: #4f483b;
  border-color: rgba(110, 96, 72, 0.28);
}

#gs-art-clear-btn:hover:not(:disabled) {
  background: rgba(84, 76, 62, 0.18);
  border-color: rgba(110, 96, 72, 0.42);
}

#gs-art-update-log-close-btn {
  background: #363d4f;
  color: #f4efe6;
  border-color: rgba(211, 188, 142, 0.35);
  min-width: 104px;
}

#gs-art-update-log-close-btn:hover:not(:disabled) {
  background: #454e65;
}

/* 更新日志弹窗 */
#gs-art-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgba(10, 14, 24, 0.68);
  backdrop-filter: blur(4px);
}

#gs-art-update-log-window {
  width: 100%;
  max-width: 480px;
  padding: 20px 22px 18px;
  border-radius: var(--gi-radius-lg);
  background: var(--gi-parchment);
  border: 2px solid var(--gi-gold);
  box-shadow: 0 24px 56px rgba(0, 0, 0, 0.55);
}

#gs-art-modal-actions {
  margin-top: 14px;
  display: flex;
  justify-content: flex-end;
}

#gs-art-update-log-wrapper {
  width: 100%;
}

#gs-art-update-log-heading-wrap {
  margin: 0 0 14px;
  padding: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

#gs-art-update-log-heading {
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--gi-ink);
}

#gs-art-update-log-diamond {
  font-size: 12px;
  color: #b48a45;
}

#gs-art-update-log-content {
  width: 100%;
  max-height: 420px;
  overflow-y: auto;
  padding: 14px 16px;
  border-radius: 8px;
  border: 1px solid rgba(110, 96, 72, 0.28);
  background: rgba(255, 255, 255, 0.56);
  color: var(--gi-ink);
}

#gs-art-update-log-content [id^="gs-art-release-"] {
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid rgba(110, 96, 72, 0.16);
}

#gs-art-update-log-content [id^="gs-art-release-"][data-last="true"] {
  padding-bottom: 0;
  margin-bottom: 0;
  border-bottom: none;
}

#gs-art-update-log-content [id^="gs-art-release-meta-"] {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 6px;
  padding: 0;
  border: none;
}

#gs-art-update-log-content [id^="gs-art-release-ver-"] {
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.3;
  color: #7d4e24;
}

#gs-art-update-log-content [id^="gs-art-release-date-"] {
  margin: 0;
  padding: 0;
  border: none;
  font-size: 12px;
  color: var(--gi-ink-muted);
}

#gs-art-update-log-content [id^="gs-art-release-list-"] {
  margin: 0;
  padding: 0 0 0 20px;
  border: none;
  list-style: decimal;
  font-size: 13px;
  line-height: 1.7;
  color: var(--gi-ink);
}

#gs-art-update-log-content [id^="gs-art-release-change-"] {
  margin: 0;
  padding: 0;
  border: none;
}

@media (max-width: 780px) {
  #gs-art-workspace-grid {
    grid-template-columns: 1fr;
  }

  #gs-art-control-fields {
    grid-template-columns: 1fr;
  }
}
</style>
