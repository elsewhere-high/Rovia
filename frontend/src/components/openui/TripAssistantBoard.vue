<script setup lang="ts">
import { RenderNode, useTriggerAction, type ComponentRenderProps } from '@openuidev/vue-lang'
import { Sparkles } from '@lucide/vue'
import type { TripAssistantBoardSchema } from './schemas'

const p = defineProps<ComponentRenderProps<typeof TripAssistantBoardSchema>>()
const triggerAction = useTriggerAction()
</script>

<template>
  <div class="openui-rovia-board" data-openui-rovia-board="true">
    <div v-if="p.props.badge || p.props.sourceToggleLabel" class="openui-rovia-toolbar">
      <span v-if="p.props.badge" class="openui-rovia-badge">
        <Sparkles :size="12" />
        {{ p.props.badge }}
      </span>
      <button
        v-if="p.props.sourceToggleLabel"
        type="button"
        class="openui-rovia-source-btn"
        @click="triggerAction('Toggle OpenUI source', undefined, { type: 'toggle_source', params: {} })"
      >
        {{ p.props.sourceToggleLabel }}
      </button>
    </div>
    <RenderNode :value="p.props.children" />
  </div>
</template>
