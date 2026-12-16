<script setup lang="ts">
import { useTriggerAction, type ComponentRenderProps } from '@openuidev/vue-lang'
import type { ReplanNoticeCardSchema } from './schemas'

const p = defineProps<ComponentRenderProps<typeof ReplanNoticeCardSchema>>()
const triggerAction = useTriggerAction()
</script>

<template>
  <section
    :class="[
      p.props.kind === 'route' ? 'route-replan-notice' : 'global-replan-confirm',
      'glass-card',
    ]"
  >
    <strong>{{ p.props.title }}</strong>
    <p>{{ p.props.description }}</p>
    <small v-if="p.props.hint">{{ p.props.hint }}</small>
    <button
      class="primary-button"
      type="button"
      :disabled="p.props.disabled"
      @click="triggerAction(p.props.buttonLabel, undefined, { type: p.props.kind === 'route' ? 'route_replan' : 'confirm_global_replan', params: {} })"
    >
      {{ p.props.buttonLabel }}
    </button>
  </section>
</template>
