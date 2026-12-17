<script setup lang="ts">
import milestones from '~/data/career-milestones.json'

const { trackEvent } = useAnalytics()

const interests = [
  {
    "src": "/images/about/beyond-the-pixels-sketch.webp",
    "alt": "Sketchbook with hand-drawn RoyVella.com layouts and avatar ideas beside a pen",
    "title": "Always Creating",
    "description": "From rough sketches to polished digital experiences, creativity rarely switches off."
  },
  {
    "src": "/images/about/beyond-the-pixels-garden.webp",
    "alt": "Before-and-after views of a backyard garden growing into flowers, vegetables, and sunflowers",
    "title": "Growing Something Good",
    "description": "A little dirt, a lot of patience, and the satisfaction of watching something take shape."
  },
  {
    "src": "/images/about/beyond-the-pixels-curiosity.webp",
    "alt": "Home workspace with code and RoyVella.com experiments displayed on a monitor",
    "title": "Curiosity Never Clocks Out",
    "description": "Always exploring new tools, experimenting with ideas, and finding better ways to design and build."
  }
]

const toolGroups = [
  { title: 'Design', tools: ['Figma', 'Adobe XD', 'Photoshop', 'Illustrator', 'Sketch', 'After Effects', 'PowerPoint'] },
  { title: 'Front-End Development', tools: ['HTML / CSS', 'Sass (SCSS)', 'Bootstrap 5', 'JavaScript', 'TypeScript', 'Angular', 'PrimeNG', 'Vue.js', 'WordPress'] },
  { title: 'Workflow & AI', tools: ['VS Code', 'Visual Studio', 'Git', 'GitHub', 'GitHub Copilot', 'Jira', 'AI-Assisted Development'] },
]

const newestFirst = ref(false)
const displayedMilestones = computed(() => newestFirst.value ? [...milestones].reverse() : milestones)

function sortCareer(newest: boolean) {
  newestFirst.value = newest
  hovered.value = null
  focused.value = null
  selected.value = 0
  expanded.value = 0
}

// Desktop previews follow focus or hover; a click keeps a chapter selected.
const selected = ref(0)
const hovered = ref<number | null>(null)
const focused = ref<number | null>(null)
const expanded = ref<number | null>(0)
const active = computed(() => focused.value ?? hovered.value ?? selected.value)
let lastTrackedChapter: string | undefined
function trackChapter(index: number) {
  const chapter = displayedMilestones.value[index]!
  if (lastTrackedChapter === chapter.id) return
  lastTrackedChapter = chapter.id
  trackEvent('timeline_interaction', { chapter_name: chapter.label })
}
watch(active, trackChapter)
function expandCareer(index: number) {
  if (expanded.value !== index) trackEvent('timeline_interaction', { chapter_name: displayedMilestones.value[index]!.label })
  expanded.value = expanded.value === index ? null : index
}

function navigateCareer(event: KeyboardEvent, index: number) {
  let next: number
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % displayedMilestones.value.length
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + displayedMilestones.value.length) % displayedMilestones.value.length
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = displayedMilestones.value.length - 1
  else return
  event.preventDefault()
  hovered.value = null
  const button = event.currentTarget as HTMLButtonElement
  button.parentElement?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus()
}
function previewCareer(event: PointerEvent, index: number) {
  if (event.pointerType === 'mouse' && (event.movementX || event.movementY)) {
    focused.value = null
    hovered.value = index
  }
}
useSeoMeta({
  title: 'About Roy | Roy Vella',
  description: 'Part designer. Part developer. Always creating. A little about Roy Vella, the work, and the road so far.',
})
</script>

<template>
  <div class="interior-page">
    <SiteHeader />
    <main id="main-content" class="about-page" tabindex="-1">
      <section class="about-intro" aria-labelledby="about-title">
        <div class="about-container container-fluid">
          <div class="row">
            <div class="about-hero-copy col-lg-6">
              <p class="about-kicker mb-2">A Little About Me</p>
              <h1 id="about-title" class="about-hero-title mb-3">PART DESIGNER.<br>PART DEVELOPER.<br><span>ALWAYS CREATING.</span></h1>
              <div class="about-introduction">
                <p class="mb-0">I sketch ideas, push pixels, write code, and <em>occasionally get a little carried away with a new project.</em></p>
                <p class="mb-0">With <strong>over 20 years in UI/UX design and front-end development</strong>, I've spent my career turning creative thinking into <strong>things people can actually use</strong>, from helping build <strong>startups later acquired by publicly traded companies</strong> to modernizing enterprise software.</p>
              </div>
              <div class="d-flex flex-wrap gap-3 mt-3">
                <NuxtLink class="btn btn-dark rounded-pill px-4 py-2 fw-semibold" href="/contact" @click="trackEvent('contact_click', { link_location: 'about_1' })">Let’s Connect →</NuxtLink>
                <NuxtLink class="btn btn-outline-dark rounded-pill px-4 py-2 fw-semibold" href="/work">View My Work →</NuxtLink>
                <a class="all-work-link d-inline-flex align-items-center fw-semibold text-nowrap" href="https://www.linkedin.com/in/roy-vella" target="_blank" rel="noopener noreferrer">LinkedIn ↗<span class="visually-hidden"> (opens in a new tab)</span></a>
              </div>
            </div>
          </div>
          <div class="about-portrait-panel">
            <img src="/images/about/hero-about-avatar.png" alt="Illustrated Roy beside a sketchbook of avatar ideas, showing the journey from sketch to digital illustration" width="995" height="640" fetchpriority="high" class="about-portrait">
          </div>
        </div>
        <svg class="about-hero-curve" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M0 32 C320 30 650 112 930 106 C1150 100 1280 24 1440 18 V120 H0 Z" />
          <path class="about-hero-curve-edge" d="M0 32 C320 30 650 112 930 106 C1150 100 1280 24 1440 18" />
        </svg>
      </section>

      <section class="about-road" aria-labelledby="about-road-title">
        <div class="about-container container-fluid">
          <p class="about-kicker mb-2">The chapters that shaped the work</p>
          <h2 id="about-road-title" class="about-section-title mb-3">The Road So Far</h2>
          <div class="career-timeline">
            <p id="career-help" class="about-copy career-help mb-4">From Dreamweaver and Fireworks to Figma, Angular and AI, a lot has changed over the years. My passion for designing and building things hasn't.</p>
            <div class="gap-2 d-flex flex-wrap align-items-center mb-3">
              <span id="timeline-order-label" class="career-sort-label fw-bold">Timeline Order</span>
              <div class="career-sort rounded-pill d-inline-flex flex-wrap gap-1" role="group" aria-labelledby="timeline-order-label">
                <button type="button" class="border-0 rounded-pill fw-semibold" :aria-pressed="!newestFirst" @click="sortCareer(false)">Oldest First</button>
                <button type="button" class="border-0 rounded-pill fw-semibold" :aria-pressed="newestFirst" @click="sortCareer(true)">Newest First</button>
              </div>
            </div>
            <div class="career-desktop d-none d-lg-block">
              <div class="career-track-scroll" tabindex="0" role="region" aria-label="Career timeline — scroll horizontally to explore all milestones">
                <div class="career-track" role="group" aria-label="Career milestones" aria-describedby="career-help" @pointerleave="hovered = null">
                  <button
                    v-for="(milestone, index) in displayedMilestones"
                    :key="milestone.id"
                    type="button"
                    class="career-marker"
                    :aria-pressed="selected === index"
                    :aria-controls="`career-panel-${milestone.id}`"
                    :data-active="active === index"
                    :data-neighbor="Math.abs(active - index) === 1"
                    @pointerenter="$event.pointerType === 'mouse' && (hovered = index)"
                    @pointermove="previewCareer($event, index)"
                    @focus="hovered = null; focused = index"
                    @blur="focused = null"
                    @click="selected = index; trackChapter(index)"
                    @keydown="navigateCareer($event, index)"
                  >
                    <span class="career-year">{{ milestone.id === 'early-web' ? 'Early 2000s' : milestone.id === 'current' ? 'Present' : '' }}</span>
                    <span class="career-dot" aria-hidden="true"></span>
                    <span class="career-label">{{ milestone.label }}</span>
                  </button>
                </div>
              </div>
            </div>
            <!-- Share each chapter's content between desktop previews and mobile expansion. -->
            <ol class="career-chapters list-unstyled mb-0 mt-lg-3">
              <li v-for="(milestone, index) in displayedMilestones" :key="milestone.id" :data-preview="active === index" :data-active="expanded === index">
                <button
                  type="button"
                  class="career-mobile-trigger d-flex d-lg-none align-items-center justify-content-between w-100 text-start"
                  :aria-expanded="expanded === index"
                  :aria-controls="`career-panel-${milestone.id}`"
                  @click="expandCareer(index)"
                >
                  <span>{{ milestone.label }}</span>
                  <span class="career-expand" aria-hidden="true">{{ expanded === index ? '−' : '+' }}</span>
                </button>
                <article :id="`career-panel-${milestone.id}`" class="career-card career-panel row g-0 overflow-hidden" :aria-labelledby="`career-title-${milestone.id}`">
                  <div class="p-3 px-md-4" :class="milestone.image ? 'col-lg-7' : 'col-12'">
                    <p v-if="milestone.date" class="about-kicker mb-2">{{ milestone.date.label ?? milestone.date.year }}</p>
                    <h3 :id="`career-title-${milestone.id}`" class="fs-3 mb-2">{{ milestone.company }}</h3>
                    <p class="career-role d-flex flex-column mb-2"><span>Work Focus</span>{{ milestone.role }}</p>
                    <p v-if="milestone.subtitle" class="small text-secondary mb-3">{{ milestone.subtitle }}</p>
                    <div v-if="milestone.dictionary" class="mb-3">
                      <p class="d-flex flex-wrap align-items-baseline gap-2 mb-1">
                        <span class="fw-medium">{{ milestone.dictionary.word }}</span>
                        <span class="small text-secondary">{{ milestone.dictionary.pronunciation }}</span>
                        <span class="small text-secondary fst-italic">{{ milestone.dictionary.partOfSpeech }}</span>
                      </p>
                      <p class="small text-secondary mb-0">{{ milestone.dictionary.definition }}</p>
                    </div>
                    <p v-for="(paragraph, paragraphIndex) in milestone.paragraphs" :key="paragraphIndex" class="about-copy" :class="paragraphIndex === milestone.paragraphs.length - 1 ? 'mb-0' : 'mb-3'">
                      <template v-for="(part, partIndex) in paragraph" :key="partIndex"><strong v-if="'strong' in part && part.strong">{{ part.text }}</strong><template v-else>{{ part.text }}</template></template>
                    </p>
                    <section v-if="milestone.highlights" class="mt-3" aria-label="Key Highlights">
                      <h4 class="h6 mb-2">Key Highlights</h4>
                      <ul class="about-copy ps-3 mb-0">
                        <li v-for="highlight in milestone.highlights" :key="highlight.label" class="mb-2">
                          <strong>{{ highlight.label }}</strong> —{{ ' ' }}
                          <template v-for="(part, i) in highlight.content" :key="i">{{ part.text }}</template>
                          <a v-if="'source' in highlight && highlight.source" class="about-text-link" :href="highlight.source.href" target="_blank" rel="noopener noreferrer" :aria-label="`Source: ${highlight.source.label} for ${highlight.label} (opens in a new tab)`"> Source ↗</a>
                        </li>
                      </ul>
                    </section>
                    <NuxtLink v-if="milestone.link" class="about-text-link d-inline-block mt-3" :href="milestone.link.href">{{ milestone.link.label }} <span aria-hidden="true">↗</span></NuxtLink>
                  </div>
                  <div v-if="milestone.image" class="col-lg-5 career-image d-flex align-items-center justify-content-center p-3">
                    <img :src="milestone.image.src" :alt="milestone.image.alt" width="800" height="600" loading="lazy">
                  </div>
                </article>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section class="about-personal about-container container-fluid" aria-labelledby="about-personal-title">
        <p class="about-kicker mb-2">Beyond the pixels</p>
        <h2 id="about-personal-title" class="about-section-title mb-4">When I'm Not Pushing Pixels...</h2>
        <div class="row g-4">
          <div v-for="interest in interests" :key="interest.title" class="col-12 col-md-6 col-lg-4">
            <article class="about-interest-card h-100 overflow-hidden d-flex flex-column">
              <div class="ratio ratio-16x9 overflow-hidden">
                <img :src="interest.src" :alt="interest.alt" class="about-interest-image object-fit-cover" loading="lazy">
              </div>
              <div class="p-4 flex-grow-1">
                <h3 class="fs-5 mb-3">{{ interest.title }}</h3>
                <p class="about-copy mb-0">{{ interest.description }}</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section class="about-toolbox about-container container-fluid" aria-labelledby="about-toolbox-title">
        <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <p class="about-kicker mb-2">From the first sketch to the last commit</p>
            <h2 id="about-toolbox-title" class="about-section-title mb-0">My Toolbox</h2>
          </div>
          <p class="about-copy mb-0">A mix of familiar tools and new possibilities.</p>
        </div>
        <div class="row g-4">
          <div v-for="group in toolGroups" :key="group.title" class="col-md-4">
            <article class="about-tool-group h-100 p-4">
              <h3 class="fs-5 mb-3">{{ group.title }}</h3>
              <ul class="d-flex flex-wrap gap-2 list-unstyled mb-0">
                <li v-for="tool in group.tools" :key="tool"><span class="badge rounded-pill text-bg-light border fw-normal px-3 py-2">{{ tool }}</span></li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section class="about-closing about-container container-fluid" aria-labelledby="about-closing-title">
        <div class="about-cta text-center p-4 p-md-5">
          <p class="about-kicker mb-3">Good things start with a conversation</p>
          <h2 id="about-closing-title" class="about-section-title mb-4">Let's Make Something Happen.</h2>
          <div class="d-flex flex-column flex-sm-row align-items-center justify-content-center gap-3">
            <NuxtLink class="btn btn-light rounded-pill px-4 py-2 fw-semibold" href="/contact" @click="trackEvent('contact_click', { link_location: 'about_2' })">Get in Touch →</NuxtLink>
            <NuxtLink class="btn btn-outline-light rounded-pill px-4 py-2 fw-semibold" href="/work">View My Work →</NuxtLink>
            <a class="all-work-link d-inline-flex align-items-center fw-semibold text-nowrap" href="https://www.linkedin.com/in/roy-vella" target="_blank" rel="noopener noreferrer">LinkedIn ↗<span class="visually-hidden"> (opens in a new tab)</span></a>
          </div>
        </div>
      </section>
    </main>
    <SiteFooter />
  </div>
</template>

<style scoped>
.about-introduction strong {
  font-weight: 600;
}

.career-sort-label {
  font-size: 0.75rem;
  color: #6c757d;
}

.career-sort {
  padding: 2px;
  background: #e9ecef;
}

.career-sort button {
  padding: 3px 9px;
  font-size: 0.75rem;
  color: #495057;
  background: transparent;
  transition: background-color 200ms ease, color 200ms ease;
}

.career-sort button[aria-pressed="true"] {
  color: #fff;
  background: #212529;
}

.about-page .career-sort button:focus-visible {
  outline: 2px solid #495057;
  outline-offset: 3px;
}

.all-work-link {
  font-size: 11px;
  color: #64748b;
  text-underline-offset: 4px;
  transition: color 180ms ease;
}

.all-work-link:hover {
  color: #111827;
  text-decoration: underline;
}

.about-cta .all-work-link {
  color: inherit;
}
@media (prefers-reduced-motion: reduce) {
  .career-sort button, .all-work-link { transition: none; }
}
</style>
