<script setup lang="ts">
import { useTriggerAction, type ComponentRenderProps } from '@openuidev/vue-lang'
import type { CandidateCardSchema } from './schemas'

const p = defineProps<ComponentRenderProps<typeof CandidateCardSchema>>()
const triggerAction = useTriggerAction()
</script>

<template>
  <article class="openui-candidate-card">
    <img
      v-if="p.props.imageUrl"
      class="recommendation-photo"
      :src="p.props.imageUrl"
      :alt="p.props.name"
      loading="lazy"
    />
    <header>
      <b>#{{ p.props.rank }} {{ p.props.name }}</b>
      <span>{{ p.props.scoreText }}</span>
    </header>
    <p>{{ p.props.reason }}</p>
    <p v-if="p.props.seasonalWarning" class="recommendation-seasonal-warning">
      {{ p.props.seasonalWarning }}
    </p>
    <p v-else-if="p.props.suitabilityReason" class="recommendation-suitability">
      {{ p.props.suitabilityReason }}
    </p>
    <p v-if="p.props.description" class="recommendation-description">{{ p.props.description }}</p>
    <a
      v-if="p.props.detailUrl"
      class="recommendation-detail"
      :href="p.props.detailUrl"
      target="_blank"
      rel="noreferrer"
    >查看详细介绍与数据来源</a>
    <footer>
      <span>{{ p.props.priceText }}</span>
      <button
        type="button"
        :disabled="p.props.seasonalExcluded"
        @click="triggerAction(`Preview add ${p.props.name}`, undefined, { type: 'preview_candidate', params: { candidateId: p.props.candidateId, operation: 'add' } })"
      >
        {{ p.props.seasonalExcluded ? '季节不符' : '加入' }}
      </button>
      <button
        v-if="p.props.canReplace"
        type="button"
        :disabled="p.props.seasonalExcluded"
        @click="triggerAction(`Preview replace ${p.props.name}`, undefined, { type: 'preview_candidate', params: { candidateId: p.props.candidateId, operation: 'replace' } })"
      >
        替换所选
      </button>
    </footer>
  </article>
</template>
