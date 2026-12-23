<script setup lang="ts" generic="T extends string | number">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

export interface GiDropdownOption<V extends string | number = string | number> {
  value: V;
  label: string;
  meta?: string;
}

const props = defineProps<{
  modelValue: T;
  options: readonly GiDropdownOption<T>[];
  idPrefix: string;
  ariaLabel: string;
  isOpenResetKey?: unknown;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: T];
}>();

const isOpen = ref(false);
const dropdownRef = ref<HTMLElement | null>(null);

const selectedOption = computed(
  () => props.options.find((option) => option.value === props.modelValue) ?? props.options[0]
);

const toggleMenu = () => {
  isOpen.value = !isOpen.value;
};

const selectOption = (value: T) => {
  emit("update:modelValue", value);
  isOpen.value = false;
};

const closeMenu = () => {
  isOpen.value = false;
};

const handleDocumentClick = (event: MouseEvent) => {
  if (!isOpen.value) {
    return;
  }
  const target = event.target as Node | null;
  if (dropdownRef.value && target && !dropdownRef.value.contains(target)) {
    closeMenu();
  }
};

const handleDocumentKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape" && isOpen.value) {
    closeMenu();
  }
};

watch(
  () => props.isOpenResetKey,
  () => {
    closeMenu();
  }
);

onMounted(() => {
  document.addEventListener("click", handleDocumentClick);
  document.addEventListener("keydown", handleDocumentKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleDocumentClick);
  document.removeEventListener("keydown", handleDocumentKeydown);
});

defineExpose({ closeMenu });
</script>

<template>
  <div :id="`${idPrefix}-dropdown`" ref="dropdownRef" data-gi-dropdown="root">
    <button
      :id="`${idPrefix}-trigger`"
      type="button"
      data-gi-dropdown="trigger"
      :data-open="isOpen ? 'true' : 'false'"
      :aria-expanded="isOpen"
      aria-haspopup="listbox"
      @click.stop="toggleMenu"
    >
      <span :id="`${idPrefix}-trigger-value`" data-gi-dropdown="trigger-value">
        <span :id="`${idPrefix}-trigger-diamond`" data-gi-dropdown="trigger-diamond" aria-hidden="true">◆</span>
        <span :id="`${idPrefix}-trigger-label`" data-gi-dropdown="trigger-label">{{ selectedOption?.label }}</span>
      </span>
      <svg :id="`${idPrefix}-chevron`" data-gi-dropdown="chevron" viewBox="0 0 16 16" aria-hidden="true">
        <path :id="`${idPrefix}-chevron-path`" d="M4 6.2 8 10.2l4-4" />
      </svg>
    </button>

    <Transition name="gs-art-dropdown-fade">
      <ul
        v-if="isOpen"
        :id="`${idPrefix}-menu`"
        data-gi-dropdown="menu"
        role="listbox"
        :aria-label="ariaLabel"
      >
        <li
          v-for="option in options"
          :id="`${idPrefix}-option-${option.value}`"
          :key="String(option.value)"
          data-gi-dropdown="option"
          role="option"
          :aria-selected="option.value === modelValue"
          :data-selected="option.value === modelValue ? 'true' : 'false'"
          @click="selectOption(option.value)"
        >
          <span :id="`${idPrefix}-option-main-${option.value}`" data-gi-dropdown="option-main">
            <span :id="`${idPrefix}-option-mark-${option.value}`" data-gi-dropdown="option-mark" aria-hidden="true">
              {{ option.value === modelValue ? "◆" : "◇" }}
            </span>
            <span :id="`${idPrefix}-option-label-${option.value}`">{{ option.label }}</span>
          </span>
          <span
            v-if="option.meta"
            :id="`${idPrefix}-option-meta-${option.value}`"
            data-gi-dropdown="option-meta"
          >
            {{ option.meta }}
          </span>
        </li>
      </ul>
    </Transition>
  </div>
</template>

<style scoped>
[data-gi-dropdown="root"] {
  position: relative;
  width: 100%;
  min-width: 120px;
}

[data-gi-dropdown="trigger"] {
  width: 100%;
  height: 36px;
  margin: 0;
  padding: 0 10px 0 11px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-radius: 6px;
  border: 1px solid rgba(169, 120, 43, 0.5);
  background: linear-gradient(180deg, #fffdf7 0%, #f5ecda 100%);
  color: #343b4a;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(92, 67, 31, 0.12);
  transition: border-color 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;
}

[data-gi-dropdown="trigger"]:hover {
  border-color: #b47d28;
  background: linear-gradient(180deg, #ffffff 0%, #f9f0de 100%);
}

[data-gi-dropdown="trigger"][data-open="true"] {
  border-color: #a9782b;
  box-shadow: 0 0 0 2px rgba(199, 148, 62, 0.24);
}

[data-gi-dropdown="trigger-value"] {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  white-space: nowrap;
}

[data-gi-dropdown="trigger-label"] {
  overflow: hidden;
  text-overflow: ellipsis;
}

[data-gi-dropdown="trigger-diamond"] {
  font-size: 9px;
  color: #c7943e;
  line-height: 1;
  flex: 0 0 auto;
}

[data-gi-dropdown="chevron"] {
  flex: 0 0 14px;
  width: 14px;
  height: 14px;
  fill: none;
  stroke: #7a5c2c;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.18s ease;
}

[data-gi-dropdown="trigger"][data-open="true"] [data-gi-dropdown="chevron"] {
  transform: rotate(180deg);
}

[data-gi-dropdown="menu"] {
  position: absolute;
  top: calc(100% + 5px);
  right: 0;
  z-index: 40;
  list-style: none;
  margin: 0;
  padding: 4px;
  min-width: 100%;
  width: max-content;
  border-radius: 8px;
  background: #fdf8ee;
  border: 1px solid rgba(169, 120, 43, 0.58);
  box-shadow:
    0 10px 24px rgba(32, 24, 14, 0.22),
    0 0 0 1px rgba(255, 255, 255, 0.65) inset;
}

[data-gi-dropdown="option"] {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: 0;
  padding: 7px 10px;
  border-radius: 6px;
  font-size: 13px;
  line-height: 1.2;
  color: #3a404f;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.14s ease, color 0.14s ease;
}

[data-gi-dropdown="option"]:hover {
  background: rgba(211, 188, 142, 0.28);
}

[data-gi-dropdown="option"][data-selected="true"] {
  background: linear-gradient(135deg, rgba(215, 172, 95, 0.34), rgba(236, 201, 128, 0.28));
  color: #5a3c11;
  font-weight: 700;
}

[data-gi-dropdown="option-main"] {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

[data-gi-dropdown="option-mark"] {
  font-size: 9px;
  color: #b8842e;
  line-height: 1;
}

[data-gi-dropdown="option-meta"] {
  font-size: 11px;
  font-weight: 600;
  color: #8c6a33;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(199, 148, 62, 0.14);
  font-variant-numeric: tabular-nums;
}

.gs-art-dropdown-fade-enter-active,
.gs-art-dropdown-fade-leave-active {
  transition: opacity 0.14s ease, transform 0.14s ease;
}

.gs-art-dropdown-fade-enter-from,
.gs-art-dropdown-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
