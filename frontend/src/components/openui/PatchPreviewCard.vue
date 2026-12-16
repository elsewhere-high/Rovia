<script setup lang="ts">
import { useTriggerAction, type ComponentRenderProps } from '@openuidev/vue-lang'
import type { PatchPreviewCardSchema } from './schemas'

const p = defineProps<ComponentRenderProps<typeof PatchPreviewCardSchema>>()
const triggerAction = useTriggerAction()
</script>

<template>
  <div class="patch-card" data-openui-patch-card="true">
    <span>修改预览</span>
    <strong>{{ p.props.operationLabel }} {{ p.props.placeName }}</strong>
    <dl>
      <div><dt>影响日期</dt><dd>第 {{ p.props.dayIndex }} 天</dd></div>
      <div><dt>时间变化</dt><dd>{{ p.props.timeDeltaText }}</dd></div>
      <div><dt>正式行程</dt><dd class="good">{{ p.props.statusText }}</dd></div>
    </dl>
    <div>
      <button
        type="button"
        @click="triggerAction('放弃修改', undefined, { type: 'reject_patch', params: { patchId: p.props.patchId } })"
      >
        放弃
      </button>
      <button
        type="button"
        class="apply"
        @click="triggerAction('确认应用', undefined, { type: 'apply_patch', params: { patchId: p.props.patchId } })"
      >
        确认应用
      </button>
    </div>
  </div>
</template>
