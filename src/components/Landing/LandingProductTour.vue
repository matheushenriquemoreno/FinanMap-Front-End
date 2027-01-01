<template>
  <section
    id="tour-interativo"
    ref="sectionRef"
    class="fm-tour"
    :class="[
      isDark ? 'fm-tour--dark' : 'fm-tour--light',
      isCompactMode ? 'fm-tour--compact' : 'fm-tour--cinematic',
      isVideoMode ? 'fm-tour--video-mode' : 'fm-tour--interactive-mode',
    ]"
    aria-label="Tour interativo pelo FinanMap"
  >
    <!-- ===== MODO CINEMATOGRÁFICO DESKTOP (> 1080px e sem reduced-motion) ===== -->
    <div v-if="!isCompactMode" class="fm-tour__sticky">
      <!-- Fundo atmosférico sutil -->
      <div class="fm-tour__atmosphere" aria-hidden="true">
        <span class="fm-tour__glow fm-tour__glow--primary" />
        <span class="fm-tour__glow fm-tour__glow--secondary" />
      </div>

      <div class="fm-tour__shell">
        <!-- Cabeçalho da seção + Seletor entre Vídeo e Passar sozinho -->
        <header class="fm-tour__header fm-tour__header--split">
          <div class="fm-tour__header-titles">
            <div class="fm-tour__eyebrow">
              <span class="fm-tour__eyebrow-dot" aria-hidden="true" />
              <span>Tour interativo</span>
            </div>
            <h2 class="fm-tour__section-title">Conheça cada tela em detalhes</h2>
          </div>

          <div class="fm-tour__mode-switch" role="group" aria-label="Modo de exploração do tour">
            <button
              type="button"
              class="fm-tour__mode-btn"
              :class="{ 'is-active': isVideoMode }"
              :aria-pressed="isVideoMode"
              @click="selectTourMode('video')"
            >
              <q-icon name="smart_display" size="17px" />
              <span>Assistir vídeo</span>
            </button>
            <button
              type="button"
              class="fm-tour__mode-btn"
              :class="{ 'is-active': !isVideoMode }"
              :aria-pressed="!isVideoMode"
              @click="selectTourMode('interactive')"
            >
              <q-icon name="touch_app" size="17px" />
              <span>Passar sozinho</span>
            </button>
          </div>
        </header>

        <!-- Palco principal: Narrativa (esquerda) + Frame Real (centro) + Trilho (direita) -->
        <div class="fm-tour__stage">
          <!-- Coluna narrativa -->
          <div class="fm-tour__narrative">
            <div class="fm-tour__meta-row">
              <!-- Odômetro 01 / 06 -->
              <div
                class="fm-tour__odometer"
                :aria-label="`Ato ${displayedDesktopIndex + 1} de ${ACTS.length}`"
              >
                <span class="fm-tour__odometer-window">
                  <Transition :name="scrollDirection >= 0 ? 'fm-odo-up' : 'fm-odo-down'">
                    <span :key="displayedDesktopIndex" class="fm-tour__odometer-digit">
                      {{ displayedDesktopFormattedIndex }}
                    </span>
                  </Transition>
                </span>
                <span class="fm-tour__odometer-sep" aria-hidden="true">/</span>
                <span class="fm-tour__odometer-total">{{ formattedTotal }}</span>
              </div>

              <span class="fm-tour__act-pill">
                <q-icon :name="displayedDesktopAct.icon" size="15px" />
                <span>{{ displayedDesktopAct.shortLabel }}</span>
              </span>
            </div>

            <Transition :name="scrollDirection >= 0 ? 'fm-copy-up' : 'fm-copy-down'" mode="out-in">
              <div :key="displayedDesktopAct.id" class="fm-tour__copy">
                <h3 class="fm-tour__act-title">{{ displayedDesktopAct.title }}</h3>
                <p class="fm-tour__act-desc">{{ displayedDesktopAct.description }}</p>

                <!-- Destaques interativos sincronizados com os callouts / capítulos -->
                <ul class="fm-tour__highlights" aria-label="Destaques desta tela">
                  <li
                    v-for="(callout, cIdx) in displayedDesktopAct.callouts"
                    :key="callout.label"
                    class="fm-tour__highlight-item"
                    :class="{ 'is-hovered': !isVideoMode && hoveredCallout === cIdx }"
                    @mouseenter="!isVideoMode && (hoveredCallout = cIdx)"
                    @mouseleave="!isVideoMode && (hoveredCallout = null)"
                    @focusin="!isVideoMode && (hoveredCallout = cIdx)"
                    @focusout="!isVideoMode && (hoveredCallout = null)"
                  >
                    <button
                      type="button"
                      class="fm-tour__highlight-btn"
                      @click="
                        isVideoMode
                          ? seekToVideoChapter(displayedDesktopIndex, true)
                          : (hoveredCallout = hoveredCallout === cIdx ? null : cIdx)
                      "
                    >
                      <span class="fm-tour__highlight-index" aria-hidden="true">
                        {{ cIdx + 1 }}
                      </span>
                      <span class="fm-tour__highlight-text">{{ callout.label }}</span>
                    </button>
                  </li>
                </ul>
              </div>
            </Transition>

            <!-- Ações do modo Vídeo no Desktop -->
            <div v-if="isVideoMode" class="fm-tour__actions">
              <button
                type="button"
                class="fm-tour__play-btn"
                :class="{ 'is-playing': isVideoPlaying }"
                :aria-pressed="isVideoPlaying"
                :aria-label="videoPlayAriaLabel"
                @click="toggleVideoPlayback"
              >
                <q-icon :name="videoPlayIcon" size="18px" />
                <span>{{ videoPlayLabel }}</span>
              </button>

              <button
                type="button"
                class="fm-tour__next-btn"
                @click="nextOrRestartVideoChapter"
              >
                <span>
                  {{
                    displayedDesktopIndex < ACTS.length - 1
                      ? `Próximo: ${displayedDesktopNextLabel}`
                      : 'Rever do início'
                  }}
                </span>
                <q-icon
                  :name="displayedDesktopIndex < ACTS.length - 1 ? 'skip_next' : 'replay'"
                  size="17px"
                />
              </button>
            </div>

            <!-- Ações do modo Passar sozinho no Desktop -->
            <div v-else class="fm-tour__actions">
              <button
                type="button"
                class="fm-tour__play-btn"
                :class="{ 'is-playing': isAutoPlaying }"
                :aria-pressed="isAutoPlaying"
                :aria-label="autoPlayAriaLabel"
                @click="toggleAutoPlay"
              >
                <span
                  v-if="isAutoPlaying"
                  class="fm-tour__play-fill"
                  aria-hidden="true"
                  :style="{ transform: `scaleX(${autoPlayProgress.toFixed(4)})` }"
                />
                <q-icon :name="isAutoPlaying ? 'pause' : 'play_arrow'" size="18px" />
                <span>{{ autoPlayLabel }}</span>
              </button>

              <button
                type="button"
                class="fm-tour__next-btn"
                @click="handleNextOrRestart"
              >
                <span>
                  {{ activeIndex < ACTS.length - 1 ? `Próximo: ${nextActLabel}` : 'Rever do início' }}
                </span>
                <q-icon
                  :name="activeIndex < ACTS.length - 1 ? 'arrow_downward' : 'replay'"
                  size="16px"
                />
              </button>
              <span v-if="activeIndex === 0 && !isAutoPlaying" class="fm-tour__scroll-hint" aria-hidden="true">
                Role para explorar
              </span>
            </div>
          </div>

          <!-- Moldura cinematográfica (16:10): Vídeo real ou Prints interativos -->
          <div class="fm-tour__showcase">
            <div class="fm-tour__browser">
              <!-- Barra minimalista estilo macOS (sem URL falsa) -->
              <div class="fm-tour__browser-bar">
                <span class="fm-tour__traffic" aria-hidden="true">
                  <i class="fm-tour__dot fm-tour__dot--red" />
                  <i class="fm-tour__dot fm-tour__dot--yellow" />
                  <i class="fm-tour__dot fm-tour__dot--green" />
                </span>
                <span class="fm-tour__browser-label">
                  <q-icon :name="displayedDesktopAct.icon" size="13px" />
                  <span>FinanMap · {{ displayedDesktopAct.label }}</span>
                </span>
                <div v-if="isVideoMode" class="fm-tour__browser-tools">
                  <span class="fm-tour__video-timer" aria-hidden="true">{{ formattedVideoTime }}</span>
                  <button
                    type="button"
                    class="fm-tour__fullscreen-btn"
                    aria-label="Abrir vídeo do tour em tela cheia"
                    title="Tela cheia"
                    @click="openVideoFullscreen"
                  >
                    <q-icon name="fullscreen" size="17px" />
                  </button>
                </div>
                <span v-else class="fm-tour__browser-theme" aria-hidden="true">
                  <q-icon :name="isDark ? 'dark_mode' : 'light_mode'" size="13px" />
                </span>
              </div>

              <!-- Viewport 16:10 exato -->
              <div class="fm-tour__viewport">
                <template v-if="isVideoMode">
                  <video
                    ref="desktopVideoRef"
                    class="fm-tour__video"
                    :src="shouldLoadVideo ? tourDesktopDark : undefined"
                    :poster="mesAMesDark"
                    muted
                    playsinline
                    preload="metadata"
                    aria-label="Vídeo demonstrativo navegando pelas 6 telas do FinanMap no desktop"
                    @loadedmetadata="onVideoLoadedMetadata"
                    @timeupdate="onVideoTimeUpdate"
                    @play="onVideoPlay"
                    @pause="onVideoPause"
                    @ended="onVideoEnded"
                    @click="toggleVideoPlayback"
                  />

                  <button
                    v-if="!isVideoPlaying"
                    type="button"
                    class="fm-tour__video-overlay-btn"
                    :aria-label="videoPlayAriaLabel"
                    @click="toggleVideoPlayback"
                  >
                    <span class="fm-tour__video-overlay-circle">
                      <q-icon :name="isVideoEnded ? 'replay' : 'play_arrow'" size="28px" />
                    </span>
                    <span class="fm-tour__video-overlay-text">
                      {{ isVideoEnded ? 'Assistir novamente' : 'Reproduzir demonstração' }}
                    </span>
                  </button>
                </template>

                <template v-else>
                  <div
                    v-if="isAutoPlaying"
                    class="fm-tour__autoplay-bar"
                    aria-hidden="true"
                    :style="{ transform: `scaleX(${autoPlayProgress.toFixed(4)})` }"
                  />

                  <div
                    v-for="(act, idx) in ACTS"
                    :key="act.id"
                    class="fm-tour__layer"
                    :class="{ 'is-active': idx === activeIndex }"
                    :style="getLayerStyle(idx)"
                    :aria-hidden="idx !== activeIndex"
                  >
                    <!-- Tema claro e escuro montados para crossfade instantâneo -->
                    <img
                      :src="act.lightImg"
                      :alt="`Tela ${act.label} do FinanMap em tema claro`"
                      class="fm-tour__img"
                      :class="{ 'is-visible': !isDark }"
                      width="2880"
                      height="1800"
                      decoding="async"
                      :loading="Math.abs(idx - activeIndex) <= 1 ? 'eager' : 'lazy'"
                      :fetchpriority="idx === activeIndex && !isDark ? 'high' : undefined"
                      draggable="false"
                    />
                    <img
                      :src="act.darkImg"
                      :alt="`Tela ${act.label} do FinanMap em tema escuro`"
                      class="fm-tour__img"
                      :class="{ 'is-visible': isDark }"
                      width="2880"
                      height="1800"
                      decoding="async"
                      :loading="Math.abs(idx - activeIndex) <= 1 ? 'eager' : 'lazy'"
                      :fetchpriority="idx === activeIndex && isDark ? 'high' : undefined"
                      draggable="false"
                    />

                    <!-- Callouts ancorados no frame 16:10 -->
                    <div class="fm-tour__callouts" aria-hidden="true">
                      <div
                        v-for="(callout, cIdx) in act.callouts"
                        :key="callout.label"
                        class="fm-callout"
                        :class="[
                          `fm-callout--${callout.placement}`,
                          `fm-callout--align-${callout.align}`,
                          {
                            'is-show': isCalloutVisible(idx),
                            'is-emphasized': idx === activeIndex && hoveredCallout === cIdx,
                          },
                        ]"
                        :style="getCalloutStyle(callout, cIdx)"
                      >
                        <span class="fm-callout__pin">
                          <span class="fm-callout__ring" />
                          <span class="fm-callout__dot" />
                        </span>
                        <span class="fm-callout__stem" />
                        <span class="fm-callout__label">{{ callout.label }}</span>
                      </div>
                    </div>
                  </div>
                </template>

                <!-- Reflexo/vinheta sutil de acabamento -->
                <div class="fm-tour__viewport-vignette" aria-hidden="true" />
              </div>
            </div>
          </div>

          <!-- Trilho vertical lateral -->
          <nav
            class="fm-tour__rail"
            :class="{ 'is-autoplaying': isDesktopPlayingActive }"
            aria-label="Navegação vertical entre atos do tour"
          >
            <span class="fm-tour__rail-counter" aria-hidden="true">
              {{ displayedDesktopFormattedIndex }}
            </span>

            <div class="fm-tour__rail-track">
              <div
                class="fm-tour__rail-fill"
                :style="{ height: `${effectiveDesktopProgressPercent}%` }"
              />
              <div
                class="fm-tour__rail-thumb"
                :style="{ top: `${effectiveDesktopProgressPercent}%` }"
              />

              <button
                v-for="(act, idx) in ACTS"
                :key="act.id"
                type="button"
                class="fm-tour__rail-node"
                :class="{
                  'is-active': idx === displayedDesktopIndex,
                  'is-passed': idx < displayedDesktopIndex,
                }"
                :style="{ top: `${(idx / (ACTS.length - 1)) * 100}%` }"
                :aria-label="`Ir para ${act.label}`"
                :aria-current="idx === displayedDesktopIndex ? 'step' : undefined"
                @click="onDesktopChapterSelect(idx)"
              >
                <span class="fm-tour__rail-node-dot" />
                <span class="fm-tour__rail-node-label">{{ act.shortLabel }}</span>
              </button>
            </div>

            <span class="fm-tour__rail-total" aria-hidden="true">{{ formattedTotal }}</span>
          </nav>
        </div>

        <!-- Scrubber horizontal inferior interativo -->
        <div class="fm-tour__scrubber" :class="{ 'is-autoplaying': isDesktopPlayingActive }">
          <div
            ref="scrubberTrackRef"
            class="fm-tour__scrubber-track"
            role="presentation"
            @pointerdown="onScrubberPointerDown"
          >
            <div class="fm-tour__scrubber-rail">
              <div
                class="fm-tour__scrubber-fill"
                :style="{ width: `${effectiveDesktopProgressPercent}%` }"
              />
              <div
                class="fm-tour__scrubber-knob"
                :style="{ left: `${effectiveDesktopProgressPercent}%` }"
              />
            </div>
          </div>

          <div class="fm-tour__scrubber-steps" role="tablist" aria-label="Capítulos do tour">
            <button
              v-for="(act, idx) in ACTS"
              :key="act.id"
              :ref="(el) => setDesktopTabRef(el, idx)"
              type="button"
              role="tab"
              class="fm-tour__scrubber-step"
              :class="{
                'is-active': idx === displayedDesktopIndex,
                'is-passed': idx < displayedDesktopIndex,
              }"
              :aria-selected="idx === displayedDesktopIndex"
              :tabindex="idx === displayedDesktopIndex ? 0 : -1"
              :aria-label="`Ato ${idx + 1}: ${act.label}`"
              @click="onDesktopChapterSelect(idx)"
              @keydown="onTablistKeydown($event, idx, false)"
            >
              <span
                v-if="!isVideoMode && isAutoPlaying && idx === autoPlayActIndex"
                class="fm-tour__step-progress"
                aria-hidden="true"
                :style="{ transform: `scaleX(${autoPlayProgress.toFixed(4)})` }"
              />
              <span class="fm-tour__scrubber-num">{{ String(idx + 1).padStart(2, '0') }}</span>
              <span class="fm-tour__scrubber-label">{{ act.shortLabel }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== MODO COMPACTO (Mobile/Tablet <= 1080px OU prefers-reduced-motion: reduce) ===== -->
    <div v-else class="fm-tour__compact">
      <header class="fm-tour__compact-header">
        <div class="fm-tour__eyebrow">
          <span class="fm-tour__eyebrow-dot" aria-hidden="true" />
          <span>Tour interativo</span>
        </div>
        <h2 class="fm-tour__section-title">Conheça cada tela em detalhes</h2>
        <p class="fm-tour__compact-subtitle">
          {{
            isVideoMode
              ? 'Assista à navegação real otimizada para celular ou toque em um módulo para pular direto.'
              : 'Selecione um módulo para explorar cada tela no seu ritmo.'
          }}
        </p>

        <div
          v-if="!isMobileViewport"
          class="fm-tour__mode-switch fm-tour__mode-switch--compact"
          role="group"
          aria-label="Modo de exploração do tour"
        >
          <button
            type="button"
            class="fm-tour__mode-btn"
            :class="{ 'is-active': isVideoMode }"
            :aria-pressed="isVideoMode"
            @click="selectTourMode('video')"
          >
            <q-icon name="smart_display" size="17px" />
            <span>Assistir vídeo</span>
          </button>
          <button
            type="button"
            class="fm-tour__mode-btn"
            :class="{ 'is-active': !isVideoMode }"
            :aria-pressed="!isVideoMode"
            @click="selectTourMode('interactive')"
          >
            <q-icon name="touch_app" size="17px" />
            <span>Passar sozinho</span>
          </button>
        </div>
      </header>

      <!-- Seletor de capítulos em pills roláveis -->
      <div ref="pillsWrapRef" class="fm-tour__pills-wrap">
        <div class="fm-tour__pills" role="tablist" aria-label="Módulos do FinanMap">
          <button
            v-for="(act, idx) in ACTS"
            :id="`fm-tour-compact-tab-${act.id}`"
            :key="act.id"
            :ref="(el) => setPillRef(el, idx)"
            type="button"
            role="tab"
            class="fm-tour__pill"
            :class="{ 'is-active': idx === displayedCompactIndex }"
            :aria-selected="idx === displayedCompactIndex"
            :aria-controls="'fm-tour-compact-panel'"
            :tabindex="idx === displayedCompactIndex ? 0 : -1"
            @click="onCompactChapterSelect(idx)"
            @keydown="onTablistKeydown($event, idx, true)"
          >
            <q-icon :name="act.icon" size="16px" />
            <span>{{ act.shortLabel }}</span>
          </button>
        </div>
      </div>

      <!-- Região de anúncio para leitores de tela (apenas navegação manual) -->
      <span class="fm-sr-only" aria-live="polite">{{ anuncioCompacto }}</span>

      <!-- Painel do módulo ativo -->
      <div
        id="fm-tour-compact-panel"
        role="tabpanel"
        :aria-labelledby="`fm-tour-compact-tab-${displayedCompactAct.id}`"
        class="fm-tour__compact-panel"
      >
        <!-- ===== VISÃO EM VÍDEO MOBILE (9:16 grande e legível no celular) ===== -->
        <div v-if="isVideoMode" class="fm-tour__compact-video-grid">
          <div class="fm-tour__phone">
            <div class="fm-tour__phone-bar">
              <span class="fm-tour__phone-notch" aria-hidden="true" />
              <span class="fm-tour__phone-label">
                <q-icon :name="displayedCompactAct.icon" size="13px" />
                <span>{{ displayedCompactAct.label }}</span>
              </span>
              <span class="fm-tour__phone-counter">
                {{ displayedCompactFormattedIndex }} / {{ formattedTotal }}
              </span>
            </div>

            <div class="fm-tour__phone-viewport">
              <video
                ref="mobileVideoRef"
                class="fm-tour__video fm-tour__video--mobile"
                :src="shouldLoadVideo ? tourMobileDark : undefined"
                :poster="tourMobilePosterDark"
                muted
                playsinline
                preload="metadata"
                aria-label="Vídeo demonstrativo da versão mobile do FinanMap percorrendo os 6 módulos"
                @loadedmetadata="onVideoLoadedMetadata"
                @timeupdate="onVideoTimeUpdate"
                @play="onVideoPlay"
                @pause="onVideoPause"
                @ended="onVideoEnded"
                @click="toggleVideoPlayback"
              />

              <button
                v-if="!isVideoPlaying"
                type="button"
                class="fm-tour__video-overlay-btn fm-tour__video-overlay-btn--mobile"
                :aria-label="videoPlayAriaLabel"
                @click="toggleVideoPlayback"
              >
                <span class="fm-tour__video-overlay-circle">
                  <q-icon :name="isVideoEnded ? 'replay' : 'play_arrow'" size="28px" />
                </span>
                <span class="fm-tour__video-overlay-text">
                  {{ isVideoEnded ? 'Assistir novamente' : 'Tocar demonstração' }}
                </span>
              </button>
            </div>

            <!-- Scrubber e controles do vídeo mobile -->
            <div class="fm-tour__phone-controls">
              <div
                ref="mobileVideoTrackRef"
                class="fm-tour__video-slider"
                role="slider"
                tabindex="0"
                aria-label="Progresso do vídeo do tour"
                :aria-valuemin="0"
                :aria-valuemax="Math.max(1, Math.round(effectiveVideoDuration))"
                :aria-valuenow="Math.round(videoCurrentTime)"
                :aria-valuetext="`${displayedCompactAct.label} (${formattedVideoTime})`"
                @pointerdown="onMobileVideoSliderPointerDown"
                @keydown="onVideoSliderKeydown"
              >
                <div class="fm-tour__video-slider-rail">
                  <div
                    class="fm-tour__video-slider-fill"
                    :style="{ width: `${videoProgressPercent}%` }"
                  />
                  <div
                    class="fm-tour__video-slider-knob"
                    :style="{ left: `${videoProgressPercent}%` }"
                  />
                </div>
              </div>

              <div class="fm-tour__phone-actions">
                <button
                  type="button"
                  class="fm-tour__play-btn fm-tour__play-btn--compact"
                  :class="{ 'is-playing': isVideoPlaying }"
                  :aria-pressed="isVideoPlaying"
                  :aria-label="videoPlayAriaLabel"
                  @click="toggleVideoPlayback"
                >
                  <q-icon :name="videoPlayIcon" size="17px" />
                  <span>{{ isVideoPlaying ? 'Pausar' : isVideoEnded ? 'Rever' : 'Reproduzir' }}</span>
                </button>

                <span class="fm-tour__video-timer fm-tour__video-timer--mobile">
                  {{ formattedVideoTime }}
                </span>

                <button
                  type="button"
                  class="fm-tour__fullscreen-pill"
                  aria-label="Abrir vídeo em tela cheia"
                  @click="openVideoFullscreen"
                >
                  <q-icon name="fullscreen" size="18px" />
                  <span>Tela cheia</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Card sincronizado com o capítulo atual do vídeo -->
          <div class="fm-tour__compact-card">
            <div class="fm-tour__compact-meta">
              <span class="fm-tour__act-pill">
                <q-icon :name="displayedCompactAct.icon" size="15px" />
                <span>{{ displayedCompactAct.shortLabel }}</span>
              </span>
              <span class="fm-tour__compact-step">
                Capítulo {{ displayedCompactFormattedIndex }} de {{ formattedTotal }}
              </span>
            </div>

            <h3 class="fm-tour__compact-title">{{ displayedCompactAct.title }}</h3>
            <p class="fm-tour__compact-desc">{{ displayedCompactAct.description }}</p>

            <ul class="fm-tour__compact-list" aria-label="Destaques desta tela">
              <li v-for="callout in displayedCompactAct.callouts" :key="callout.label">
                <span class="fm-tour__compact-check" aria-hidden="true">
                  <q-icon name="check" size="13px" />
                </span>
                <span>{{ callout.label }}</span>
              </li>
            </ul>

            <div class="fm-tour__compact-nav">
              <button
                type="button"
                class="fm-tour__nav-btn fm-tour__nav-btn--ghost"
                :disabled="displayedCompactIndex === 0"
                @click="seekToVideoChapter(displayedCompactIndex - 1, true)"
              >
                <q-icon name="chevron_left" size="18px" />
                <span>Anterior</span>
              </button>

              <div class="fm-tour__compact-dots" aria-hidden="true">
                <i
                  v-for="(act, idx) in ACTS"
                  :key="act.id"
                  :class="{ 'is-active': idx === displayedCompactIndex }"
                />
              </div>

              <button
                type="button"
                class="fm-tour__nav-btn fm-tour__nav-btn--primary"
                :disabled="displayedCompactIndex === ACTS.length - 1"
                @click="seekToVideoChapter(displayedCompactIndex + 1, true)"
              >
                <span>Próximo</span>
                <q-icon name="chevron_right" size="18px" />
              </button>
            </div>
          </div>
        </div>

        <!-- ===== VISÃO PASSAR SOZINHO (Prints estáticos 16:10 claro/escuro) ===== -->
        <template v-else>
          <!-- Frame do print real nítido em 16:10 (sem callouts espremidos) -->
          <div class="fm-tour__compact-browser">
            <div class="fm-tour__browser-bar fm-tour__browser-bar--compact" aria-hidden="true">
              <span class="fm-tour__traffic">
                <i class="fm-tour__dot fm-tour__dot--red" />
                <i class="fm-tour__dot fm-tour__dot--yellow" />
                <i class="fm-tour__dot fm-tour__dot--green" />
              </span>
              <span class="fm-tour__browser-label">
                <q-icon :name="compactAct.icon" size="13px" />
                <span>FinanMap · {{ compactAct.label }}</span>
              </span>
              <span class="fm-tour__compact-counter">
                {{ compactFormattedIndex }} / {{ formattedTotal }}
              </span>
            </div>

            <div :key="compactAct.id" class="fm-tour__compact-viewport">
              <img
                :src="compactAct.lightImg"
                :alt="`Tela ${compactAct.label} do FinanMap em tema claro`"
                class="fm-tour__img"
                :class="{ 'is-visible': !isDark }"
                width="2880"
                height="1800"
                decoding="async"
                draggable="false"
              />
              <img
                :src="compactAct.darkImg"
                :alt="`Tela ${compactAct.label} do FinanMap em tema escuro`"
                class="fm-tour__img"
                :class="{ 'is-visible': isDark }"
                width="2880"
                height="1800"
                decoding="async"
                draggable="false"
              />
            </div>

            <!-- Barra contínua de progresso do modo compacto -->
            <div
              class="fm-tour__compact-scrubber"
              :class="{ 'is-autoplaying': isAutoPlaying }"
              aria-hidden="true"
            >
              <div
                class="fm-tour__compact-scrubber-fill"
                :style="{ width: `${compactDisplayProgressPercent}%` }"
              />
            </div>
          </div>

          <!-- Detalhes do ato selecionado -->
          <div class="fm-tour__compact-card">
            <div class="fm-tour__compact-meta">
              <span class="fm-tour__act-pill">
                <q-icon :name="compactAct.icon" size="15px" />
                <span>{{ compactAct.shortLabel }}</span>
              </span>
              <button
                type="button"
                class="fm-tour__play-btn fm-tour__play-btn--compact"
                :class="{ 'is-playing': isAutoPlaying }"
                :aria-pressed="isAutoPlaying"
                :aria-label="autoPlayAriaLabel"
                @click="toggleAutoPlay"
              >
                <span
                  v-if="isAutoPlaying"
                  class="fm-tour__play-fill"
                  aria-hidden="true"
                  :style="{ transform: `scaleX(${autoPlayProgress.toFixed(4)})` }"
                />
                <q-icon :name="isAutoPlaying ? 'pause' : 'play_arrow'" size="16px" />
                <span>{{ isAutoPlaying ? 'Pausar' : 'Avançar auto' }}</span>
              </button>
            </div>

            <h3 class="fm-tour__compact-title">{{ compactAct.title }}</h3>
            <p class="fm-tour__compact-desc">{{ compactAct.description }}</p>

            <ul class="fm-tour__compact-list" aria-label="Destaques desta tela">
              <li v-for="callout in compactAct.callouts" :key="callout.label">
                <span class="fm-tour__compact-check" aria-hidden="true">
                  <q-icon name="check" size="13px" />
                </span>
                <span>{{ callout.label }}</span>
              </li>
            </ul>

            <!-- Controles Anterior / Próximo -->
            <div class="fm-tour__compact-nav">
              <button
                type="button"
                class="fm-tour__nav-btn fm-tour__nav-btn--ghost"
                :disabled="compactIndex === 0"
                @click="selectCompactAct(compactIndex - 1)"
              >
                <q-icon name="chevron_left" size="18px" />
                <span>Anterior</span>
              </button>

              <div class="fm-tour__compact-dots" aria-hidden="true">
                <i
                  v-for="(act, idx) in ACTS"
                  :key="act.id"
                  :class="{ 'is-active': idx === compactIndex }"
                />
              </div>

              <button
                type="button"
                class="fm-tour__nav-btn fm-tour__nav-btn--primary"
                :disabled="compactIndex === ACTS.length - 1"
                @click="selectCompactAct(compactIndex + 1)"
              >
                <span>Próximo</span>
                <q-icon name="chevron_right" size="18px" />
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ComponentPublicInstance, CSSProperties } from 'vue';

// Imports estáticos dos prints reais 2880×1800 (16:10 HiDPI 2x) para bundle Vite e CSP rígida
import mesAMesLight from 'src/assets/landing/mes-a-mes-light.png';
import mesAMesDark from 'src/assets/landing/mes-a-mes-dark.png';
import dashboardLight from 'src/assets/landing/dashboard-light.png';
import dashboardDark from 'src/assets/landing/dashboard-dark.png';
import metasLight from 'src/assets/landing/metas-light.png';
import metasDark from 'src/assets/landing/metas-dark.png';
import comprasLight from 'src/assets/landing/compras-light.png';
import comprasDark from 'src/assets/landing/compras-dark.png';
import custosFixosLight from 'src/assets/landing/custos-fixos-light.png';
import custosFixosDark from 'src/assets/landing/custos-fixos-dark.png';
import compartilhadoLight from 'src/assets/landing/compartilhado-light.png';
import compartilhadoDark from 'src/assets/landing/compartilhado-dark.png';
import tourDesktopDark from 'src/assets/landing/tour-desktop-dark.webm';
import tourMobileDark from 'src/assets/landing/tour-mobile-dark.webm';
import tourMobilePosterDark from 'src/assets/landing/tour-mobile-poster-dark.png';

type TourViewMode = 'video' | 'interactive';

interface TourCallout {
  x: number;
  y: number;
  label: string;
  placement: 'top' | 'bottom' | 'left';
  align: 'left' | 'center' | 'right';
  stemHeight: number;
}

interface TourAct {
  id: string;
  label: string;
  shortLabel: string;
  icon: string;
  title: string;
  description: string;
  lightImg: string;
  darkImg: string;
  desktopVideoStart: number;
  mobileVideoStart: number;
  callouts: TourCallout[];
}

const props = defineProps<{
  isDark: boolean;
}>();

const ACTS: TourAct[] = [
  {
    id: 'mes-a-mes',
    label: 'Mês a Mês',
    shortLabel: 'Mês a Mês',
    icon: 'calendar_month',
    title: 'Todo o mês em um só ritmo',
    description:
      'Rendimentos, despesas e investimentos lado a lado, com agrupamento de cartão, parcelas e status pago sem distorcer os totais.',
    lightImg: mesAMesLight,
    darkImg: mesAMesDark,
    desktopVideoStart: 0,
    mobileVideoStart: 0,
    callouts: [
      {
        x: 61,
        y: 18,
        label: 'Resumo mensal consolidado',
        placement: 'bottom',
        align: 'center',
        stemHeight: 16,
      },
      {
        x: 61,
        y: 49,
        label: 'Status pago sem afetar totais',
        placement: 'top',
        align: 'center',
        stemHeight: 26,
      },
      {
        x: 33,
        y: 57,
        label: 'Cartão de crédito agrupado',
        placement: 'bottom',
        align: 'left',
        stemHeight: 28,
      },
    ],
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    icon: 'bar_chart',
    title: 'Indicadores claros, sem planilhas',
    description:
      'Compare períodos personalizados com sparklines de tendência, saldo total ou média mensal e distribuição por categoria.',
    lightImg: dashboardLight,
    darkImg: dashboardDark,
    desktopVideoStart: 7.35,
    mobileVideoStart: 6.58,
    callouts: [
      {
        x: 45,
        y: 31,
        label: 'Tendência de receitas, gastos e aportes',
        placement: 'top',
        align: 'center',
        stemHeight: 28,
      },
      {
        x: 39,
        y: 66,
        label: 'Alternância Total e Média mensal',
        placement: 'bottom',
        align: 'center',
        stemHeight: 30,
      },
      {
        x: 82,
        y: 55,
        label: 'Resumo proporcional do período',
        placement: 'top',
        align: 'right',
        stemHeight: 30,
      },
    ],
  },
  {
    id: 'metas-financeiras',
    label: 'Metas Financeiras',
    shortLabel: 'Metas',
    icon: 'emoji_events',
    title: 'Objetivos que saem do papel',
    description:
      'Acompanhe cada meta com barra de progresso, prazo restante, histórico de aportes e opção de arquivar conquistas.',
    lightImg: metasLight,
    darkImg: metasDark,
    desktopVideoStart: 15.68,
    mobileVideoStart: 16.38,
    callouts: [
      {
        x: 58,
        y: 30,
        label: 'Progresso consolidado das metas',
        placement: 'top',
        align: 'center',
        stemHeight: 28,
      },
      {
        x: 35,
        y: 63,
        label: 'Quanto falta e prazo restante',
        placement: 'bottom',
        align: 'center',
        stemHeight: 30,
      },
      {
        x: 83,
        y: 63,
        label: 'Meta concluída com histórico',
        placement: 'top',
        align: 'right',
        stemHeight: 30,
      },
    ],
  },
  {
    id: 'compras-planejadas',
    label: 'Compras Planejadas',
    shortLabel: 'Compras',
    icon: 'shopping_cart',
    title: 'Planeje antes de comprar',
    description:
      'Organize desejos por prioridade, salve links de lojas e transforme a compra concluída direto em despesa do mês.',
    lightImg: comprasLight,
    darkImg: comprasDark,
    desktopVideoStart: 21.42,
    mobileVideoStart: 23.28,
    callouts: [
      {
        x: 36,
        y: 59,
        label: 'Estimativa e prioridade clara',
        placement: 'top',
        align: 'center',
        stemHeight: 30,
      },
      {
        x: 58,
        y: 74,
        label: 'Links salvos de lojas',
        placement: 'bottom',
        align: 'center',
        stemHeight: 26,
      },
      {
        x: 83,
        y: 42,
        label: 'Pendentes e compradas separadas',
        placement: 'top',
        align: 'right',
        stemHeight: 28,
      },
    ],
  },
  {
    id: 'custos-fixos',
    label: 'Custos Fixos',
    shortLabel: 'Custos Fixos',
    icon: 'receipt_long',
    title: 'Compromissos sem esquecimento',
    description:
      'Controle vencimentos recorrentes, receba lembretes por e-mail e lance no mês com um clique.',
    lightImg: custosFixosLight,
    darkImg: custosFixosDark,
    desktopVideoStart: 26.18,
    mobileVideoStart: 30.35,
    callouts: [
      {
        x: 32,
        y: 41,
        label: 'Dia de vencimento sempre visível',
        placement: 'bottom',
        align: 'left',
        stemHeight: 32,
      },
      {
        x: 43,
        y: 41,
        label: 'Ative ou pause quando precisar',
        placement: 'top',
        align: 'center',
        stemHeight: 30,
      },
      {
        x: 78,
        y: 26,
        label: 'Exclusivo do proprietário',
        placement: 'bottom',
        align: 'right',
        stemHeight: 28,
      },
    ],
  },
  {
    id: 'modo-compartilhado',
    label: 'Modo Compartilhado',
    shortLabel: 'Compartilhado',
    icon: 'group',
    title: 'Finanças a dois ou em família',
    description:
      'Convide alguém por e-mail com permissão de edição ou somente leitura e alterne entre contas em um clique.',
    lightImg: compartilhadoLight,
    darkImg: compartilhadoDark,
    desktopVideoStart: 30.5,
    mobileVideoStart: 35.6,
    callouts: [
      {
        x: 68.5,
        y: 5.2,
        label: 'Troca rápida de conta no topo',
        placement: 'left',
        align: 'right',
        stemHeight: 24,
      },
      {
        x: 10,
        y: 59,
        label: 'Custos fixos protegidos',
        placement: 'bottom',
        align: 'left',
        stemHeight: 24,
      },
      {
        x: 57,
        y: 95,
        label: 'Dock indicando conta e permissão',
        placement: 'top',
        align: 'center',
        stemHeight: 26,
      },
    ],
  },
];

// Helpers matemáticos puros (autocontidos)
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Estado reativo do palco cinematográfico, modo compacto e player em vídeo
const sectionRef = ref<HTMLElement | null>(null);
const scrubberTrackRef = ref<HTMLElement | null>(null);
const pillsWrapRef = ref<HTMLElement | null>(null);
const desktopVideoRef = ref<HTMLVideoElement | null>(null);
const mobileVideoRef = ref<HTMLVideoElement | null>(null);
const mobileVideoTrackRef = ref<HTMLElement | null>(null);

const progress = ref(0);
const activeIndex = ref(0);
const scrollDirection = ref(1);
const hoveredCallout = ref<number | null>(null);

const compactIndex = ref(0);
const isMobileViewport = ref(false);
const prefersReducedMotion = ref(false);
const anuncioCompacto = ref('');

// Controle do seletor de modo: Vídeo por padrão no mobile, Passar sozinho no desktop
const tourMode = ref<TourViewMode>('interactive');
const hasUserChosenMode = ref(false);
const shouldLoadVideo = ref(false);
const isVideoPlaying = ref(false);
const isVideoEnded = ref(false);
const videoCurrentTime = ref(0);
const videoDuration = ref(0);
let isDraggingMobileVideoSlider = false;
let hasAutoStartedMobileVideo = false;
let videoPreloadObserver: IntersectionObserver | null = null;

const isVideoMode = computed(() => isMobileViewport.value || tourMode.value === 'video');

const pillRefs = ref<Array<HTMLButtonElement | null>>([]);
const desktopTabRefs = ref<Array<HTMLButtonElement | null>>([]);

function setPillRef(el: Element | ComponentPublicInstance | null, idx: number) {
  pillRefs.value[idx] = el instanceof HTMLButtonElement ? el : null;
}

function setDesktopTabRef(el: Element | ComponentPublicInstance | null, idx: number) {
  desktopTabRefs.value[idx] = el instanceof HTMLButtonElement ? el : null;
}

function precarregarImagensAdjacentes(idx: number) {
  if (typeof Image === 'undefined') return;
  for (const vizinho of [idx - 1, idx + 1]) {
    const act = ACTS[vizinho];
    if (!act) continue;
    const img = new Image();
    img.src = props.isDark ? act.darkImg : act.lightImg;
  }
}

const isCompactMode = computed(() => isMobileViewport.value || prefersReducedMotion.value);
const actPosition = computed(() => progress.value * (ACTS.length - 1));
const progressPercent = computed(() => progress.value * 100);

const activeAct = computed(() => ACTS[activeIndex.value] ?? ACTS[0]!);
const compactAct = computed(() => ACTS[compactIndex.value] ?? ACTS[0]!);

const formattedIndex = computed(() => String(activeIndex.value + 1).padStart(2, '0'));
const compactFormattedIndex = computed(() => String(compactIndex.value + 1).padStart(2, '0'));
const formattedTotal = computed(() => String(ACTS.length).padStart(2, '0'));

const nextActLabel = computed(() => {
  const next = ACTS[activeIndex.value + 1];
  return next ? next.shortLabel : '';
});

// ===== Estado derivado e controles do modo Vídeo =====
const fallbackVideoDuration = computed(() => (isCompactMode.value ? 43 : 37.37));
const effectiveVideoDuration = computed(() =>
  videoDuration.value > 0 ? videoDuration.value : fallbackVideoDuration.value,
);

const videoProgressPercent = computed(() => {
  const dur = effectiveVideoDuration.value;
  if (dur <= 0) return 0;
  return clamp((videoCurrentTime.value / dur) * 100, 0, 100);
});

const videoChapterIndex = computed(() => {
  const t = videoCurrentTime.value + 0.15;
  let found = 0;
  for (let i = 0; i < ACTS.length; i += 1) {
    const act = ACTS[i];
    if (!act) continue;
    const start = isCompactMode.value ? act.mobileVideoStart : act.desktopVideoStart;
    if (t >= start) {
      found = i;
    }
  }
  return found;
});

const displayedDesktopIndex = computed(() =>
  isVideoMode.value ? videoChapterIndex.value : activeIndex.value,
);
const displayedDesktopAct = computed(() => ACTS[displayedDesktopIndex.value] ?? ACTS[0]!);
const displayedDesktopFormattedIndex = computed(() =>
  String(displayedDesktopIndex.value + 1).padStart(2, '0'),
);
const displayedDesktopNextLabel = computed(() => {
  const next = ACTS[displayedDesktopIndex.value + 1];
  return next ? next.shortLabel : '';
});
const effectiveDesktopProgressPercent = computed(() =>
  isVideoMode.value ? videoProgressPercent.value : displayProgressPercent.value,
);

const displayedCompactIndex = computed(() =>
  isVideoMode.value ? videoChapterIndex.value : compactIndex.value,
);
const displayedCompactAct = computed(() => ACTS[displayedCompactIndex.value] ?? ACTS[0]!);
const displayedCompactFormattedIndex = computed(() =>
  String(displayedCompactIndex.value + 1).padStart(2, '0'),
);

function formatSeconds(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const formattedVideoTime = computed(
  () => `${formatSeconds(videoCurrentTime.value)} / ${formatSeconds(effectiveVideoDuration.value)}`,
);

const videoPlayIcon = computed(() => {
  if (isVideoPlaying.value) return 'pause';
  return isVideoEnded.value ? 'replay' : 'play_arrow';
});

const videoPlayLabel = computed(() => {
  if (isVideoPlaying.value) return 'Pausar vídeo';
  return isVideoEnded.value ? 'Assistir novamente' : 'Reproduzir vídeo';
});

const videoPlayAriaLabel = computed(() => {
  if (isVideoPlaying.value) return 'Pausar vídeo demonstrativo do FinanMap';
  return isVideoEnded.value
    ? 'Assistir novamente ao vídeo demonstrativo do FinanMap'
    : 'Reproduzir vídeo demonstrativo do FinanMap';
});

function getActiveVideoElement(): HTMLVideoElement | null {
  return isCompactMode.value ? mobileVideoRef.value : desktopVideoRef.value;
}

function pauseActiveVideo() {
  desktopVideoRef.value?.pause();
  mobileVideoRef.value?.pause();
  isVideoPlaying.value = false;
}

async function playActiveVideo() {
  shouldLoadVideo.value = true;
  await nextTick();
  const video = getActiveVideoElement();
  if (!video) return;
  if (isVideoEnded.value || (video.duration && video.currentTime >= video.duration - 0.1)) {
    video.currentTime = 0;
    videoCurrentTime.value = 0;
    isVideoEnded.value = false;
  }
  try {
    await video.play();
    isVideoPlaying.value = true;
  } catch {
    isVideoPlaying.value = false;
  }
}

function toggleVideoPlayback() {
  if (isVideoPlaying.value) {
    pauseActiveVideo();
  } else {
    void playActiveVideo();
  }
}

function onVideoLoadedMetadata(event: Event) {
  const target = event.target as HTMLVideoElement | null;
  if (target && Number.isFinite(target.duration) && target.duration > 0) {
    videoDuration.value = target.duration;
  }
}

function onVideoTimeUpdate(event: Event) {
  const target = event.target as HTMLVideoElement | null;
  if (!target) return;
  videoCurrentTime.value = target.currentTime;
  if (Number.isFinite(target.duration) && target.duration > 0) {
    videoDuration.value = target.duration;
  }
}

function onVideoPlay() {
  isVideoPlaying.value = true;
  isVideoEnded.value = false;
}

function onVideoPause() {
  isVideoPlaying.value = false;
}

function onVideoEnded() {
  isVideoPlaying.value = false;
  isVideoEnded.value = true;
}

async function seekToVideoChapter(index: number, autoPlayAfterSeek = true) {
  const safeIdx = clamp(index, 0, ACTS.length - 1);
  const act = ACTS[safeIdx];
  if (!act) return;

  shouldLoadVideo.value = true;
  await nextTick();
  const targetTime = isCompactMode.value ? act.mobileVideoStart : act.desktopVideoStart;
  videoCurrentTime.value = targetTime;
  isVideoEnded.value = false;

  const video = getActiveVideoElement();
  if (video) {
    try {
      video.currentTime = targetTime;
    } catch {
      // Caso metadata ainda não tenha carregado, aplica assim que carregar
      video.addEventListener(
        'loadedmetadata',
        () => {
          video.currentTime = targetTime;
        },
        { once: true },
      );
    }
  }

  if (autoPlayAfterSeek) {
    void playActiveVideo();
  }
}

function nextOrRestartVideoChapter() {
  if (displayedDesktopIndex.value < ACTS.length - 1) {
    void seekToVideoChapter(displayedDesktopIndex.value + 1, true);
  } else {
    void seekToVideoChapter(0, true);
  }
}

function openVideoFullscreen() {
  const video = getActiveVideoElement() as
    | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
    | null;
  if (!video) return;
  if (typeof video.requestFullscreen === 'function') {
    void video.requestFullscreen().catch(() => undefined);
  } else if (typeof video.webkitEnterFullscreen === 'function') {
    video.webkitEnterFullscreen();
  }
}

function seekVideoByRatio(ratio: number) {
  const dur = effectiveVideoDuration.value;
  if (dur <= 0) return;
  const nextTime = clamp(ratio, 0, 1) * dur;
  videoCurrentTime.value = nextTime;
  isVideoEnded.value = false;
  const video = getActiveVideoElement();
  if (video && Number.isFinite(video.duration) && video.duration > 0) {
    video.currentTime = nextTime;
  }
}

function scrubMobileVideoFromClientX(clientX: number) {
  const track = mobileVideoTrackRef.value;
  if (!track) return;
  const rect = track.getBoundingClientRect();
  if (rect.width <= 0) return;
  shouldLoadVideo.value = true;
  seekVideoByRatio((clientX - rect.left) / rect.width);
}

function onMobileVideoSliderPointerDown(event: PointerEvent) {
  isDraggingMobileVideoSlider = true;
  scrubMobileVideoFromClientX(event.clientX);
  window.addEventListener('pointermove', onMobileVideoSliderPointerMove);
  window.addEventListener('pointerup', onMobileVideoSliderPointerUp);
  window.addEventListener('pointercancel', onMobileVideoSliderPointerUp);
}

function onMobileVideoSliderPointerMove(event: PointerEvent) {
  if (!isDraggingMobileVideoSlider) return;
  scrubMobileVideoFromClientX(event.clientX);
}

function onMobileVideoSliderPointerUp() {
  isDraggingMobileVideoSlider = false;
  window.removeEventListener('pointermove', onMobileVideoSliderPointerMove);
  window.removeEventListener('pointerup', onMobileVideoSliderPointerUp);
  window.removeEventListener('pointercancel', onMobileVideoSliderPointerUp);
}

function onVideoSliderKeydown(event: KeyboardEvent) {
  const dur = effectiveVideoDuration.value;
  if (dur <= 0) return;
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    seekVideoByRatio((videoCurrentTime.value + 3) / dur);
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    seekVideoByRatio((videoCurrentTime.value - 3) / dur);
  } else if (event.key === 'Home') {
    event.preventDefault();
    seekVideoByRatio(0);
  } else if (event.key === 'End') {
    event.preventDefault();
    seekVideoByRatio(1);
  }
}

async function selectTourMode(mode: TourViewMode) {
  if (isMobileViewport.value && mode === 'interactive') return;
  hasUserChosenMode.value = true;
  if (tourMode.value === mode) return;

  const previousActIdx = isCompactMode.value
    ? displayedCompactIndex.value
    : displayedDesktopIndex.value;

  stopAutoPlay();

  // Ao sair do palco sticky 460vh para o modo vídeo no desktop, mantém o topo da seção alinhado
  const wasStickyDesktop = !isCompactMode.value && tourMode.value === 'interactive';
  const sectionTopBefore =
    sectionRef.value && typeof window !== 'undefined'
      ? window.scrollY + sectionRef.value.getBoundingClientRect().top
      : null;

  tourMode.value = mode;

  if (mode === 'video') {
    shouldLoadVideo.value = true;
    await nextTick();
    if (wasStickyDesktop && sectionTopBefore !== null) {
      window.scrollTo({ top: Math.max(0, sectionTopBefore - 24), behavior: 'auto' });
    }
    await seekToVideoChapter(previousActIdx, !prefersReducedMotion.value);
  } else {
    pauseActiveVideo();
    if (isCompactMode.value) {
      compactIndex.value = previousActIdx;
    } else {
      activeIndex.value = previousActIdx;
      await nextTick();
      measureScrollProgress();
      scrollToAct(previousActIdx, 'auto');
    }
  }
}

function centerCompactPillHorizontally(idx: number) {
  const wrap = pillsWrapRef.value;
  const pill = pillRefs.value[idx];
  if (!wrap || !pill) return;
  const targetLeft = pill.offsetLeft - wrap.clientWidth / 2 + pill.offsetWidth / 2;
  wrap.scrollTo({
    left: Math.max(0, targetLeft),
    behavior: prefersReducedMotion.value ? 'auto' : 'smooth',
  });
}

// ===== Modo automático (Play/Pause) =====
const AUTOPLAY_DURATION_MS = 4800;
const isAutoPlaying = ref(false);
const autoPlayProgress = ref(0);
const autoPlayActIndex = ref(0);
let autoPlayRafId: number | null = null;
let autoPlayActStartedAt = 0;
let tourVisibilityObserver: IntersectionObserver | null = null;
let isSectionVisible = true;

const currentTourIndex = computed(() =>
  isCompactMode.value ? compactIndex.value : activeIndex.value,
);

const displayProgressPercent = computed(() => {
  if (!isAutoPlaying.value) {
    return progressPercent.value;
  }
  const totalSegments = ACTS.length - 1;
  if (autoPlayActIndex.value >= totalSegments) {
    return 100;
  }
  const segmentProgress = (autoPlayActIndex.value + autoPlayProgress.value) / totalSegments;
  return clamp(segmentProgress * 100, 0, 100);
});

const compactDisplayProgressPercent = computed(() => {
  const totalSegments = ACTS.length - 1;
  if (!isAutoPlaying.value) {
    return clamp((compactIndex.value / totalSegments) * 100, 0, 100);
  }
  if (autoPlayActIndex.value >= totalSegments) {
    return 100;
  }
  return clamp(((autoPlayActIndex.value + autoPlayProgress.value) / totalSegments) * 100, 0, 100);
});

const autoPlayLabel = computed(() => {
  if (isAutoPlaying.value) return 'Pausar';
  return currentTourIndex.value >= ACTS.length - 1 ? 'Reproduzir novamente' : 'Reproduzir tour';
});

const autoPlayAriaLabel = computed(() => {
  if (isAutoPlaying.value) return 'Pausar apresentação automática do tour';
  return currentTourIndex.value >= ACTS.length - 1
    ? 'Reiniciar apresentação automática do tour desde o início'
    : 'Iniciar apresentação automática do tour';
});

const MANUAL_SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

function onManualWheelOrTouch() {
  stopAutoPlay();
}

function onManualKeydown(event: KeyboardEvent) {
  if (MANUAL_SCROLL_KEYS.has(event.key)) {
    stopAutoPlay();
  }
}

function attachManualInterruptListeners() {
  window.addEventListener('wheel', onManualWheelOrTouch, { passive: true });
  window.addEventListener('touchstart', onManualWheelOrTouch, { passive: true });
  window.addEventListener('keydown', onManualKeydown);
}

function detachManualInterruptListeners() {
  window.removeEventListener('wheel', onManualWheelOrTouch);
  window.removeEventListener('touchstart', onManualWheelOrTouch);
  window.removeEventListener('keydown', onManualKeydown);
}

function stopAutoPlay() {
  if (autoPlayRafId !== null) {
    window.cancelAnimationFrame(autoPlayRafId);
    autoPlayRafId = null;
  }
  detachManualInterruptListeners();
  isAutoPlaying.value = false;
  autoPlayProgress.value = 0;
}

function tickAutoPlay(now: number) {
  if (!isAutoPlaying.value || document.hidden || !isSectionVisible) {
    stopAutoPlay();
    return;
  }

  const elapsed = now - autoPlayActStartedAt;
  autoPlayProgress.value = clamp(elapsed / AUTOPLAY_DURATION_MS, 0, 1);

  if (elapsed >= AUTOPLAY_DURATION_MS) {
    if (autoPlayActIndex.value >= ACTS.length - 1) {
      stopAutoPlay();
      return;
    }

    autoPlayActIndex.value += 1;
    if (isCompactMode.value) {
      compactIndex.value = autoPlayActIndex.value;
    } else {
      scrollToAct(autoPlayActIndex.value, 'smooth');
    }
    autoPlayActStartedAt = now;
    autoPlayProgress.value = 0;
  }

  autoPlayRafId = window.requestAnimationFrame(tickAutoPlay);
}

function startAutoPlay() {
  if (typeof window === 'undefined' || document.hidden || !isSectionVisible) return;

  const indiceInicial = currentTourIndex.value >= ACTS.length - 1 ? 0 : currentTourIndex.value;

  if (currentTourIndex.value >= ACTS.length - 1) {
    if (isCompactMode.value) {
      compactIndex.value = 0;
    } else {
      scrollToAct(0, 'smooth');
    }
  } else if (!isCompactMode.value && Math.abs(actPosition.value - activeIndex.value) > 0.08) {
    scrollToAct(activeIndex.value, 'smooth');
  }

  stopAutoPlay();
  autoPlayActIndex.value = indiceInicial;
  isAutoPlaying.value = true;
  autoPlayProgress.value = 0;
  autoPlayActStartedAt = performance.now();
  attachManualInterruptListeners();
  autoPlayRafId = window.requestAnimationFrame(tickAutoPlay);
}

function toggleAutoPlay() {
  if (isAutoPlaying.value) {
    stopAutoPlay();
  } else {
    startAutoPlay();
  }
}

const isDesktopPlayingActive = computed(() =>
  isVideoMode.value ? isVideoPlaying.value : isAutoPlaying.value,
);

function onVisibilityChange() {
  if (document.hidden) {
    stopAutoPlay();
    pauseActiveVideo();
  }
}

watch(displayedDesktopIndex, (next, prev) => {
  if (next !== prev) {
    scrollDirection.value = next > prev ? 1 : -1;
    hoveredCallout.value = null;
  }
});

// Controle de scroll com requestAnimationFrame
let rafId: number | null = null;
let mobileMql: MediaQueryList | null = null;
let motionMql: MediaQueryList | null = null;
let isDraggingScrubber = false;

function updateMediaQueries() {
  if (typeof window === 'undefined') return;
  isMobileViewport.value = mobileMql ? mobileMql.matches : window.innerWidth <= 1080;
  prefersReducedMotion.value = motionMql ? motionMql.matches : false;
  if (isMobileViewport.value) {
    tourMode.value = 'video';
  } else if (!hasUserChosenMode.value) {
    tourMode.value = 'interactive';
  }
}

function measureScrollProgress() {
  rafId = null;
  if (isCompactMode.value || isVideoMode.value) return;

  const el = sectionRef.value;
  if (!el) return;

  const rect = el.getBoundingClientRect();
  const totalScrollable = rect.height - window.innerHeight;
  if (totalScrollable <= 0) {
    progress.value = 0;
    activeIndex.value = 0;
    return;
  }

  const nextProgress = clamp(-rect.top / totalScrollable, 0, 1);
  progress.value = nextProgress;
  activeIndex.value = clamp(Math.round(nextProgress * (ACTS.length - 1)), 0, ACTS.length - 1);
}

function scheduleMeasure() {
  if (rafId !== null) return;
  rafId = window.requestAnimationFrame(measureScrollProgress);
}

function getTargetScrollForProgress(targetProgress: number): number {
  const el = sectionRef.value;
  if (!el) return 0;

  const clamped = clamp(targetProgress, 0, 1);
  const sectionTop = window.scrollY + el.getBoundingClientRect().top;
  const totalScrollable = Math.max(0, el.offsetHeight - window.innerHeight);
  return sectionTop + totalScrollable * clamped;
}

function scrollToAct(index: number, behavior: ScrollBehavior = 'smooth') {
  const safeIndex = clamp(index, 0, ACTS.length - 1);
  const targetProgress = safeIndex / (ACTS.length - 1);
  const top = getTargetScrollForProgress(targetProgress);
  window.scrollTo({ top, behavior });
}

function handleSelectAct(index: number) {
  stopAutoPlay();
  scrollToAct(index);
}

function handleNextOrRestart() {
  stopAutoPlay();
  if (activeIndex.value < ACTS.length - 1) {
    scrollToAct(activeIndex.value + 1);
  } else {
    scrollToAct(0);
  }
}

function selectCompactAct(index: number) {
  stopAutoPlay();
  compactIndex.value = clamp(index, 0, ACTS.length - 1);
}

function onDesktopChapterSelect(index: number) {
  if (isVideoMode.value) {
    void seekToVideoChapter(index, true);
  } else {
    handleSelectAct(index);
  }
}

function onCompactChapterSelect(index: number) {
  const safeIdx = clamp(index, 0, ACTS.length - 1);
  if (isVideoMode.value) {
    const act = ACTS[safeIdx];
    if (act) {
      anuncioCompacto.value = `Pulando vídeo para ${act.label} (${safeIdx + 1} de ${ACTS.length})`;
    }
    void seekToVideoChapter(safeIdx, true);
  } else {
    selectCompactAct(safeIdx);
  }
}

function onTablistKeydown(event: KeyboardEvent, idx: number, isCompact: boolean) {
  let destino: number | null = null;
  if (event.key === 'ArrowRight') destino = (idx + 1) % ACTS.length;
  else if (event.key === 'ArrowLeft') destino = (idx - 1 + ACTS.length) % ACTS.length;
  else if (event.key === 'Home') destino = 0;
  else if (event.key === 'End') destino = ACTS.length - 1;
  if (destino === null) return;

  event.preventDefault();
  if (isCompact) {
    onCompactChapterSelect(destino);
    pillRefs.value[destino]?.focus();
  } else {
    onDesktopChapterSelect(destino);
    desktopTabRefs.value[destino]?.focus();
  }
}

// Interação de clique/arraste no scrubber inferior
function scrubFromClientX(clientX: number) {
  const track = scrubberTrackRef.value;
  if (!track) return;

  const rect = track.getBoundingClientRect();
  if (rect.width <= 0) return;

  const nextProgress = clamp((clientX - rect.left) / rect.width, 0, 1);
  if (isVideoMode.value) {
    shouldLoadVideo.value = true;
    seekVideoByRatio(nextProgress);
    return;
  }
  const top = getTargetScrollForProgress(nextProgress);
  window.scrollTo({ top, behavior: 'auto' });
}

function onScrubberPointerDown(event: PointerEvent) {
  if (isCompactMode.value) return;
  stopAutoPlay();
  isDraggingScrubber = true;
  scrubFromClientX(event.clientX);
  window.addEventListener('pointermove', onScrubberPointerMove);
  window.addEventListener('pointerup', onScrubberPointerUp);
  window.addEventListener('pointercancel', onScrubberPointerUp);
}

function onScrubberPointerMove(event: PointerEvent) {
  if (!isDraggingScrubber) return;
  scrubFromClientX(event.clientX);
}

function onScrubberPointerUp() {
  isDraggingScrubber = false;
  window.removeEventListener('pointermove', onScrubberPointerMove);
  window.removeEventListener('pointerup', onScrubberPointerUp);
  window.removeEventListener('pointercancel', onScrubberPointerUp);
}

// Estilo contínuo de cada camada (parallax de profundidade + crossfade)
function getLayerStyle(index: number): CSSProperties {
  const delta = index - actPosition.value;
  const dist = Math.abs(delta);

  if (dist > 1.25) {
    return {
      opacity: 0,
      visibility: 'hidden',
      pointerEvents: 'none',
      transform: 'none',
      willChange: 'auto',
      zIndex: 0,
    };
  }

  // Em repouso absoluto no ato ativo, remove transform/will-change para nitidez 1:1 sem blur GPU
  if (dist < 0.002) {
    return {
      opacity: 1,
      visibility: 'visible',
      pointerEvents: 'auto',
      transform: 'none',
      willChange: 'auto',
      zIndex: 15,
    };
  }

  const opacity = 1 - smoothStep(0.14, 0.88, dist);
  // Entrando (delta > 0): escala 0.955 -> 1.0 | Saindo (delta < 0): escala 1.0 -> 1.028
  const scale = delta >= 0 ? 1 - delta * 0.045 : 1 + Math.abs(delta) * 0.028;
  const translateY = delta * 18;
  const zIndex = Math.round((1.5 - dist) * 10);

  return {
    opacity: Number(opacity.toFixed(4)),
    visibility: opacity > 0.005 ? 'visible' : 'hidden',
    pointerEvents: dist < 0.4 ? 'auto' : 'none',
    transform: `scale(${scale.toFixed(4)}) translate3d(0, ${translateY.toFixed(2)}px, 0)`,
    willChange: 'transform, opacity',
    zIndex,
  };
}

function isCalloutVisible(actIdx: number): boolean {
  return Math.abs(actIdx - actPosition.value) < 0.34;
}

function getCalloutStyle(callout: TourCallout, calloutIdx: number): CSSProperties {
  return {
    left: `${callout.x}%`,
    top: `${callout.y}%`,
    '--stem-h': `${callout.stemHeight}px`,
    '--callout-delay': `${calloutIdx * 95}ms`,
  } as CSSProperties;
}

// Sincroniza pill ativa visível, anúncio acessível e pré-carregamento no modo compacto
watch(displayedCompactIndex, async (idx) => {
  if (!isVideoMode.value) {
    precarregarImagensAdjacentes(idx);
    const act = ACTS[idx];
    if (act && !isAutoPlaying.value) {
      anuncioCompacto.value = `Exibindo ${act.label} (${idx + 1} de ${ACTS.length})`;
    }
  }
  await nextTick();
  centerCompactPillHorizontally(idx);
});

// Sincronia quando o viewport muda entre compacto e cinematográfico
watch(isCompactMode, (compact) => {
  stopAutoPlay();
  pauseActiveVideo();
  videoCurrentTime.value = 0;
  videoDuration.value = 0;
  isVideoEnded.value = false;
  if (compact) {
    compactIndex.value = activeIndex.value;
    precarregarImagensAdjacentes(compactIndex.value);
  } else {
    activeIndex.value = compactIndex.value;
    scheduleMeasure();
  }
});

onMounted(() => {
  if (typeof window === 'undefined') return;

  mobileMql = window.matchMedia('(max-width: 1080px)');
  motionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
  updateMediaQueries();
  if (isCompactMode.value) {
    precarregarImagensAdjacentes(compactIndex.value);
  }
  if (isVideoMode.value) {
    shouldLoadVideo.value = true;
  }

  mobileMql.addEventListener('change', updateMediaQueries);
  motionMql.addEventListener('change', updateMediaQueries);

  window.addEventListener('scroll', scheduleMeasure, { passive: true });
  window.addEventListener('resize', scheduleMeasure, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  if (sectionRef.value && typeof IntersectionObserver !== 'undefined') {
    videoPreloadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          shouldLoadVideo.value = true;
          videoPreloadObserver?.disconnect();
          videoPreloadObserver = null;
        }
      },
      { rootMargin: '380px 0px' },
    );
    videoPreloadObserver.observe(sectionRef.value);

    tourVisibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isSectionVisible = entry.isIntersecting;
        if (!entry.isIntersecting) {
          stopAutoPlay();
          pauseActiveVideo();
        } else if (
          isVideoMode.value &&
          isMobileViewport.value &&
          !prefersReducedMotion.value &&
          !hasAutoStartedMobileVideo
        ) {
          hasAutoStartedMobileVideo = true;
          void playActiveVideo();
        }
      },
      { threshold: 0.22 },
    );
    tourVisibilityObserver.observe(sectionRef.value);
  }

  measureScrollProgress();
});

onBeforeUnmount(() => {
  stopAutoPlay();
  pauseActiveVideo();
  tourVisibilityObserver?.disconnect();
  tourVisibilityObserver = null;
  videoPreloadObserver?.disconnect();
  videoPreloadObserver = null;

  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }

  mobileMql?.removeEventListener('change', updateMediaQueries);
  motionMql?.removeEventListener('change', updateMediaQueries);

  window.removeEventListener('scroll', scheduleMeasure);
  window.removeEventListener('resize', scheduleMeasure);
  document.removeEventListener('visibilitychange', onVisibilityChange);
  window.removeEventListener('pointermove', onScrubberPointerMove);
  window.removeEventListener('pointerup', onScrubberPointerUp);
  window.removeEventListener('pointercancel', onScrubberPointerUp);
  window.removeEventListener('pointermove', onMobileVideoSliderPointerMove);
  window.removeEventListener('pointerup', onMobileVideoSliderPointerUp);
  window.removeEventListener('pointercancel', onMobileVideoSliderPointerUp);
});
</script>

<style scoped lang="scss">
/* ===== TOKENS LOCAIS POR TEMA (sem :global(body.body--dark)) ===== */
.fm-tour {
  --tour-accent: #1d169c;
  --tour-accent-bright: #4f46e5;
  --tour-accent-soft: rgba(29, 22, 156, 0.1);
  --tour-accent-glow: rgba(79, 70, 229, 0.45);
  --tour-surface: var(--bg-card, #ffffff);
  --tour-surface-muted: #f1f3f9;
  --tour-ink: var(--text-primary, #14172a);
  --tour-ink-muted: var(--text-secondary, #525975);
  --tour-border: rgba(20, 23, 42, 0.1);
  --tour-browser-bar: #f3f4f8;
  --tour-browser-shadow:
    0 28px 64px -22px rgba(20, 23, 62, 0.24),
    0 12px 24px -12px rgba(20, 23, 62, 0.12),
    0 0 0 1px rgba(20, 23, 42, 0.08);
  --tour-callout-bg: rgba(15, 19, 44, 0.86);
  --tour-callout-border: rgba(255, 255, 255, 0.24);
  --tour-callout-ink: #f8fafc;
  --tour-callout-stem: rgba(29, 22, 156, 0.88);
  --tour-callout-dot: #4f46e5;
  --tour-rail-line: rgba(20, 23, 42, 0.14);
  --tour-ease: cubic-bezier(0.2, 0.8, 0.2, 1);

  position: relative;
  width: 100%;
  max-width: 100%;
  color: var(--tour-ink);
  background: var(--bg-primary, #f7f7f7);
  scroll-margin-top: 72px;
  overflow-x: clip;
}

.fm-tour--dark {
  --tour-accent: #818cf8;
  --tour-accent-bright: #a5b4fc;
  --tour-accent-soft: rgba(129, 140, 248, 0.16);
  --tour-accent-glow: rgba(129, 140, 248, 0.55);
  --tour-surface: var(--bg-card, #1c1e2a);
  --tour-surface-muted: rgba(255, 255, 255, 0.05);
  --tour-ink: var(--text-primary, #f4f5fa);
  --tour-ink-muted: var(--text-secondary, #a8aec4);
  --tour-border: rgba(255, 255, 255, 0.1);
  --tour-browser-bar: #1e202b;
  --tour-browser-shadow:
    0 34px 80px -24px rgba(0, 0, 0, 0.72),
    0 14px 32px -14px rgba(29, 22, 156, 0.34),
    0 0 0 1px rgba(255, 255, 255, 0.1);
  --tour-callout-bg: rgba(16, 18, 34, 0.86);
  --tour-callout-border: rgba(165, 180, 252, 0.36);
  --tour-callout-ink: #f8fafc;
  --tour-callout-stem: rgba(165, 180, 252, 0.9);
  --tour-callout-dot: #a5b4fc;
  --tour-rail-line: rgba(255, 255, 255, 0.16);
}

/* ===== PALCO CINEMATOGRÁFICO (Desktop > 1080px) ===== */
.fm-tour--cinematic {
  height: 460vh;
}

.fm-tour--cinematic.fm-tour--video-mode {
  height: auto;
}

.fm-tour__sticky {
  position: sticky;
  top: 0;
  height: 100svh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(60px, 6.4vh, 74px) clamp(18px, 2.6vw, 40px) clamp(12px, 1.8vh, 22px);
  overflow-x: clip;
}

.fm-tour--cinematic.fm-tour--video-mode .fm-tour__sticky {
  position: relative;
  height: auto;
  min-height: min(100svh, 860px);
  padding: clamp(64px, 7vh, 84px) clamp(18px, 2.6vw, 40px) clamp(40px, 5vh, 64px);
}

.fm-tour__atmosphere {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.fm-tour__glow {
  position: absolute;
  border-radius: 999px;
  filter: blur(110px);
  opacity: 0.24;
}

.fm-tour--dark .fm-tour__glow {
  opacity: 0.3;
}

.fm-tour__glow--primary {
  width: 44vw;
  height: 44vw;
  max-width: 620px;
  max-height: 620px;
  right: -8%;
  top: 8%;
  background: radial-gradient(circle, rgba(79, 70, 229, 0.42) 0%, transparent 70%);
}

.fm-tour__glow--secondary {
  width: 34vw;
  height: 34vw;
  max-width: 480px;
  max-height: 480px;
  left: -6%;
  bottom: 4%;
  background: radial-gradient(circle, rgba(29, 22, 156, 0.26) 0%, transparent 72%);
}

.fm-tour__shell {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 1440px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: clamp(8px, 1.4vh, 16px);
}

/* Cabeçalho discreto + Seletor de modo (Vídeo / Passar sozinho) */
.fm-tour__header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.fm-tour__header--split {
  flex-direction: row;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.fm-tour__header-titles {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.fm-tour__mode-switch {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: var(--tour-surface);
  border: 1px solid var(--tour-border);
  box-shadow: 0 6px 20px -12px rgba(20, 23, 62, 0.22);
}

.fm-tour__mode-switch--compact {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;
  max-width: 420px;
  margin-top: 6px;
}

.fm-tour__mode-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 38px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--tour-ink-muted);
  font: inherit;
  font-size: 0.83rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 0.22s ease,
    color 0.22s ease,
    border-color 0.22s ease,
    box-shadow 0.22s ease;
}

.fm-tour__mode-switch--compact .fm-tour__mode-btn {
  min-height: 40px;
  padding: 0 12px;
  font-size: 0.82rem;
}

.fm-tour__mode-btn:hover {
  color: var(--tour-ink);
}

.fm-tour__mode-btn.is-active {
  background: #1d169c;
  border-color: #1d169c;
  color: #ffffff;
  box-shadow: 0 6px 16px -6px rgba(29, 22, 156, 0.55);
}

.fm-tour--dark .fm-tour__mode-btn.is-active {
  background: #6366f1;
  border-color: #6366f1;
  color: #ffffff;
  box-shadow: 0 6px 16px -6px rgba(99, 102, 241, 0.55);
}

.fm-tour__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--tour-accent);
}

.fm-tour__eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--tour-accent-bright);
  box-shadow: 0 0 10px var(--tour-accent-glow);
}

.fm-tour__section-title {
  margin: 0;
  font-size: clamp(1.15rem, 1.8vw, 1.55rem);
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.2;
  color: var(--tour-ink);
}

/* Palco principal: 3 colunas (Narrativa | Frame 16:10 | Trilho vertical) */
.fm-tour__stage {
  display: grid;
  grid-template-columns: minmax(255px, 320px) minmax(0, 1fr) 40px;
  align-items: center;
  gap: clamp(16px, 2vw, 32px);
  min-width: 0;
}

/* ===== NARRATIVA ESQUERDA ===== */
.fm-tour__narrative {
  display: flex;
  flex-direction: column;
  gap: clamp(12px, 1.8vh, 20px);
  min-width: 0;
}

.fm-tour__meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

/* Odômetro tipo Halden Peaks */
.fm-tour__odometer {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.fm-tour__odometer-window {
  position: relative;
  display: inline-block;
  width: 2.1ch;
  height: 1.05em;
  overflow: hidden;
  font-size: clamp(1.85rem, 2.6vw, 2.45rem);
  font-weight: 700;
  letter-spacing: -0.04em;
  color: var(--tour-ink);
}

.fm-tour__odometer-digit {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: baseline;
}

.fm-tour__odometer-sep {
  font-size: 1rem;
  font-weight: 400;
  color: var(--tour-ink-muted);
  opacity: 0.65;
}

.fm-tour__odometer-total {
  font-size: 1rem;
  font-weight: 600;
  color: var(--tour-ink-muted);
}

.fm-tour__act-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: 999px;
  background: var(--tour-accent-soft);
  color: var(--tour-accent);
  border: 1px solid color-mix(in srgb, var(--tour-accent) 22%, transparent);
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.fm-tour__copy {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: clamp(200px, 28vh, 250px);
}

.fm-tour__act-title {
  margin: 0;
  font-size: clamp(1.45rem, 2.1vw, 2.05rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.12;
  color: var(--tour-ink);
}

.fm-tour__act-desc {
  margin: 0;
  font-size: clamp(0.88rem, 1.05vw, 0.98rem);
  line-height: 1.58;
  color: var(--tour-ink-muted);
}

.fm-tour__highlights {
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.fm-tour__highlight-btn {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--tour-ink);
  font: inherit;
  font-size: 0.84rem;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition:
    background-color 0.22s ease,
    border-color 0.22s ease,
    transform 0.22s var(--tour-ease);
}

.fm-tour__highlight-btn:hover,
.fm-tour__highlight-item.is-hovered .fm-tour__highlight-btn {
  background: var(--tour-accent-soft);
  border-color: color-mix(in srgb, var(--tour-accent) 26%, transparent);
  transform: translateX(3px);
}

.fm-tour__highlight-index {
  flex: 0 0 22px;
  height: 22px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.72rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  background: var(--tour-surface-muted);
  color: var(--tour-accent);
  border: 1px solid var(--tour-border);
  transition: background-color 0.22s ease, color 0.22s ease;
}

.fm-tour__highlight-item.is-hovered .fm-tour__highlight-index {
  background: var(--tour-accent-bright);
  color: #ffffff;
  border-color: transparent;
}

.fm-tour__highlight-text {
  line-height: 1.3;
}

.fm-tour__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.fm-tour__play-btn {
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid #1d169c;
  background: #1d169c;
  color: #ffffff;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition:
    background-color 0.22s ease,
    border-color 0.22s ease,
    transform 0.22s var(--tour-ease),
    box-shadow 0.22s ease;
}

.fm-tour__play-btn > .q-icon,
.fm-tour__play-btn > span:not(.fm-tour__play-fill) {
  position: relative;
  z-index: 1;
}

.fm-tour__play-fill {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: rgba(29, 22, 156, 0.16);
  transform-origin: left center;
  pointer-events: none;
}

.fm-tour--dark .fm-tour__play-fill {
  background: rgba(165, 180, 252, 0.22);
}

.fm-tour__play-btn:hover {
  background: #2b23b8;
  border-color: #2b23b8;
  transform: translateY(-1px);
  box-shadow: 0 8px 20px -8px rgba(29, 22, 156, 0.55);
}

.fm-tour__play-btn.is-playing {
  background: var(--tour-surface);
  color: var(--tour-accent);
  border-color: color-mix(in srgb, var(--tour-accent) 45%, transparent);
}

.fm-tour--dark .fm-tour__play-btn {
  background: #6366f1;
  border-color: #6366f1;
  color: #ffffff;
}

.fm-tour--dark .fm-tour__play-btn:hover {
  background: #818cf8;
  border-color: #818cf8;
}

.fm-tour--dark .fm-tour__play-btn.is-playing {
  background: rgba(129, 140, 248, 0.16);
  color: #c7d2fe;
  border-color: rgba(165, 180, 252, 0.45);
}

.fm-tour__play-btn--compact {
  min-height: 40px;
  height: auto;
  padding: 0 14px;
  font-size: 0.8rem;
}

.fm-tour__autoplay-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  z-index: 6;
  background: linear-gradient(90deg, #1d169c 0%, #6366f1 100%);
  transform-origin: left center;
  pointer-events: none;
}

.fm-tour--dark .fm-tour__autoplay-bar {
  background: linear-gradient(90deg, #6366f1 0%, #a5b4fc 100%);
}

.fm-tour__next-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--tour-accent) 32%, transparent);
  background: var(--tour-accent-soft);
  color: var(--tour-accent);
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.22s ease,
    transform 0.22s var(--tour-ease),
    box-shadow 0.22s ease;
}

.fm-tour__next-btn:hover {
  background: #1d169c;
  border-color: #1d169c;
  color: #ffffff;
  transform: translateY(-1px);
  box-shadow: 0 8px 20px -8px rgba(29, 22, 156, 0.55);
}

.fm-tour--dark .fm-tour__next-btn:hover {
  background: #6366f1;
  border-color: #6366f1;
  color: #ffffff;
}

.fm-tour__scroll-hint {
  font-size: 0.76rem;
  color: var(--tour-ink-muted);
  opacity: 0.78;
}

/* ===== MOLDURA DO PRINT REAL (16:10) ===== */
.fm-tour__showcase {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  width: 100%;
}

.fm-tour__browser {
  /* Limita a largura para que o aspect 16:10 caiba 100% em 1280×720 e 1440×900 com máxima leitura */
  width: min(100%, calc((100svh - 210px) * 1.6));
  max-width: 1020px;
  border-radius: 18px;
  background: var(--tour-surface);
  box-shadow: var(--tour-browser-shadow);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.fm-tour__browser-bar {
  height: 32px;
  padding: 0 14px;
  display: grid;
  grid-template-columns: minmax(60px, auto) 1fr minmax(60px, auto);
  align-items: center;
  gap: 8px;
  background: var(--tour-browser-bar);
  border-bottom: 1px solid var(--tour-border);
  flex-shrink: 0;
}

.fm-tour__browser-tools {
  justify-self: end;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.fm-tour__video-timer {
  font-size: 0.72rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--tour-ink-muted);
  white-space: nowrap;
}

.fm-tour__fullscreen-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--tour-ink-muted);
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.fm-tour__fullscreen-btn:hover {
  background: var(--tour-surface-muted);
  color: var(--tour-ink);
}

.fm-tour__video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  background: #0f111a;
  cursor: pointer;
}

.fm-tour__video-overlay-btn {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border: 0;
  background: radial-gradient(circle, rgba(12, 14, 26, 0.52) 0%, rgba(12, 14, 26, 0.22) 70%);
  color: #ffffff;
  font: inherit;
  cursor: pointer;
  transition: background-color 0.22s ease;
}

.fm-tour__video-overlay-circle {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(99, 102, 241, 0.94);
  border: 1.5px solid rgba(255, 255, 255, 0.38);
  box-shadow:
    0 16px 36px -8px rgba(0, 0, 0, 0.65),
    0 0 0 8px rgba(99, 102, 241, 0.2);
  transition: transform 0.22s var(--tour-ease), background-color 0.22s ease;
}

.fm-tour__video-overlay-btn:hover .fm-tour__video-overlay-circle {
  transform: scale(1.06);
  background: #4f46e5;
}

.fm-tour__video-overlay-text {
  padding: 5px 13px;
  border-radius: 999px;
  background: rgba(15, 18, 34, 0.84);
  border: 1px solid rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.fm-tour__traffic {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.fm-tour__dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  display: inline-block;
}

.fm-tour__dot--red {
  background: #ff5f57;
}

.fm-tour__dot--yellow {
  background: #febc2e;
}

.fm-tour__dot--green {
  background: #28c840;
}

.fm-tour__browser-label {
  justify-self: center;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--tour-ink-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fm-tour__browser-theme {
  justify-self: end;
  color: var(--tour-ink-muted);
  display: inline-flex;
  align-items: center;
}

/* Wrapper 16:10 exato dos prints 2880×1800 (2x Retina) */
.fm-tour__viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  background: #0f111a;
  overflow: hidden;
}

.fm-tour__layer {
  position: absolute;
  inset: 0;
  transform-origin: 50% 50%;
}

.fm-tour__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  opacity: 0;
  transition: opacity 0.35s ease;
  user-select: none;
  pointer-events: none;
}

.fm-tour__img.is-visible {
  opacity: 1;
}

.fm-tour__viewport-vignette {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
}

/* ===== ANOTAÇÕES ANCORADAS (inspiradas em .tag do Halden Peaks) ===== */
.fm-tour__callouts {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
}

.fm-callout {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
  transition: opacity 0.32s ease;
}

.fm-callout.is-show {
  opacity: 1;
}

/* Ponto luminoso exatamente em (x%, y%) */
.fm-callout__pin {
  position: absolute;
  left: 0;
  top: 0;
  transform: translate(-50%, -50%) scale(0);
  width: 11px;
  height: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.38s var(--callout-delay, 0ms) cubic-bezier(0.2, 0.9, 0.25, 1.3);
}

.fm-callout.is-show .fm-callout__pin {
  transform: translate(-50%, -50%) scale(1);
}

.fm-callout.is-emphasized .fm-callout__pin {
  transform: translate(-50%, -50%) scale(1.32);
}

.fm-callout__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ffffff;
  border: 2px solid var(--tour-callout-dot);
  box-shadow: 0 0 12px var(--tour-accent-glow), 0 0 0 3px rgba(255, 255, 255, 0.5);
}

.fm-callout__ring {
  position: absolute;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 1.5px solid var(--tour-callout-dot);
  opacity: 0.7;
  animation: fm-callout-pulse 2.2s ease-out infinite;
}

.fm-callout.is-emphasized .fm-callout__ring {
  animation-duration: 1.2s;
  border-width: 2px;
}

/* Haste vertical crescendo */
.fm-callout__stem {
  position: absolute;
  left: 0;
  width: 1.5px;
  height: 0;
  transform: translateX(-50%);
  background: var(--tour-callout-stem);
  box-shadow: 0 0 8px var(--tour-accent-glow);
  transition: height 0.42s var(--callout-delay, 0ms) var(--tour-ease);
}

.fm-callout--top .fm-callout__stem {
  bottom: 5px;
}

.fm-callout--bottom .fm-callout__stem {
  top: 5px;
}

.fm-callout.is-show .fm-callout__stem {
  height: var(--stem-h, 28px);
}

.fm-callout--left .fm-callout__stem {
  left: auto;
  right: 5px;
  top: 50%;
  width: 0;
  height: 1.5px;
  transform: translateY(-50%);
  background: linear-gradient(270deg, rgba(165, 180, 252, 0.95), rgba(165, 180, 252, 0.25));
  transition: width 0.42s var(--callout-delay, 0ms) var(--tour-ease);
}

.fm-callout--left.is-show .fm-callout__stem {
  width: var(--stem-h, 24px);
  height: 1.5px;
}

/* Rótulo glassmorphism */
.fm-callout__label {
  position: absolute;
  padding: 7px 14px;
  border-radius: 10px;
  background: var(--tour-callout-bg);
  border: 1px solid var(--tour-callout-border);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: var(--tour-callout-ink);
  font-size: clamp(0.82rem, 0.98vw, 0.94rem);
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.25;
  white-space: nowrap;
  box-shadow: 0 10px 24px -10px rgba(0, 0, 0, 0.52);
  opacity: 0;
  transition:
    opacity 0.36s calc(var(--callout-delay, 0ms) + 120ms) ease,
    transform 0.45s calc(var(--callout-delay, 0ms) + 90ms) cubic-bezier(0.2, 0.9, 0.25, 1.2),
    border-color 0.22s ease,
    box-shadow 0.22s ease;
}

.fm-callout--top .fm-callout__label {
  bottom: calc(var(--stem-h, 28px) + 7px);
}

.fm-callout--bottom .fm-callout__label {
  top: calc(var(--stem-h, 28px) + 7px);
}

.fm-callout--left .fm-callout__label {
  right: calc(var(--stem-h, 24px) + 10px);
  top: 50%;
  left: auto;
  transform: translate(6px, -50%) scale(0.94);
}

.fm-callout--left.is-show .fm-callout__label {
  transform: translate(0, -50%) scale(1);
}

/* Alinhamento horizontal seguro para evitar corte nas bordas */
.fm-callout--align-center .fm-callout__label {
  left: 0;
  transform: translate(-50%, 6px) scale(0.94);
}

.fm-callout--align-left .fm-callout__label {
  left: -10px;
  transform: translate(0, 6px) scale(0.94);
}

.fm-callout--align-right .fm-callout__label {
  right: -10px;
  transform: translate(0, 6px) scale(0.94);
}

.fm-callout.is-show .fm-callout__label {
  opacity: 1;
}

.fm-callout--align-center.is-show .fm-callout__label {
  transform: translate(-50%, 0) scale(1);
}

.fm-callout--align-left.is-show .fm-callout__label,
.fm-callout--align-right.is-show .fm-callout__label {
  transform: translate(0, 0) scale(1);
}

.fm-callout--left.fm-callout--align-left .fm-callout__label,
.fm-callout--left.fm-callout--align-right .fm-callout__label,
.fm-callout--left.fm-callout--align-center .fm-callout__label {
  right: calc(var(--stem-h, 24px) + 10px);
  top: 50%;
  left: auto;
  transform: translate(6px, -50%) scale(0.94);
}

.fm-callout--left.fm-callout--align-left.is-show .fm-callout__label,
.fm-callout--left.fm-callout--align-right.is-show .fm-callout__label,
.fm-callout--left.fm-callout--align-center.is-show .fm-callout__label {
  transform: translate(0, -50%) scale(1);
}

.fm-callout.is-emphasized .fm-callout__label {
  border-color: #a5b4fc;
  box-shadow: 0 0 0 2px rgba(129, 140, 248, 0.42), 0 12px 28px -8px rgba(29, 22, 156, 0.65);
}

@keyframes fm-callout-pulse {
  0% {
    transform: scale(0.55);
    opacity: 0.85;
  }
  100% {
    transform: scale(1.65);
    opacity: 0;
  }
}

/* ===== TRILHO VERTICAL LATERAL ===== */
.fm-tour__rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  height: min(360px, 46vh);
  justify-self: center;
}

.fm-tour__rail-counter,
.fm-tour__rail-total {
  font-size: 0.7rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.06em;
  color: var(--tour-ink-muted);
}

.fm-tour__rail-counter {
  color: var(--tour-accent);
}

.fm-tour__rail-track {
  position: relative;
  flex: 1 1 auto;
  width: 2px;
  background: var(--tour-rail-line);
  border-radius: 999px;
}

.fm-tour__rail-fill {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  border-radius: 999px;
  background: linear-gradient(180deg, #1d169c 0%, #6366f1 100%);
  transition: height 0.22s ease;
}

.fm-tour--dark .fm-tour__rail-fill {
  background: linear-gradient(180deg, #6366f1 0%, #a5b4fc 100%);
}

.fm-tour__rail.is-autoplaying .fm-tour__rail-fill {
  transition: none;
  background-image: linear-gradient(180deg, #1d169c 0%, #818cf8 50%, #1d169c 100%);
  background-size: 100% 200%;
  animation: fm-rail-loading 1.6s linear infinite;
}

.fm-tour--dark .fm-tour__rail.is-autoplaying .fm-tour__rail-fill {
  background-image: linear-gradient(180deg, #6366f1 0%, #c7d2fe 50%, #6366f1 100%);
}

.fm-tour__rail-thumb {
  position: absolute;
  left: 50%;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  background: #ffffff;
  border: 2.5px solid var(--tour-accent-bright);
  box-shadow: 0 0 0 4px var(--tour-accent-soft), 0 0 14px var(--tour-accent-glow);
  pointer-events: none;
  z-index: 3;
  transition: top 0.22s ease;
}

.fm-tour__rail.is-autoplaying .fm-tour__rail-thumb {
  transition: none;
  animation: fm-knob-pulse 1.5s ease-in-out infinite;
}

.fm-tour__rail-node {
  position: absolute;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2;
}

.fm-tour__rail-node-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--tour-rail-line);
  transition: transform 0.22s ease, background-color 0.22s ease;
}

.fm-tour__rail-node.is-passed .fm-tour__rail-node-dot {
  background: var(--tour-accent-bright);
}

.fm-tour__rail-node.is-active .fm-tour__rail-node-dot {
  background: transparent;
}

.fm-tour__rail-node:hover .fm-tour__rail-node-dot {
  transform: scale(1.45);
  background: var(--tour-accent-bright);
}

.fm-tour__rail-node-label {
  position: absolute;
  right: 26px;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--tour-callout-bg);
  color: var(--tour-callout-ink);
  font-size: 0.7rem;
  font-weight: 600;
  white-space: nowrap;
  opacity: 0;
  transform: translateX(6px);
  pointer-events: none;
  transition: opacity 0.2s ease, transform 0.2s var(--tour-ease);
}

.fm-tour__rail-node:hover .fm-tour__rail-node-label,
.fm-tour__rail-node:focus-visible .fm-tour__rail-node-label {
  opacity: 1;
  transform: translateX(0);
}

/* ===== SCRUBBER HORIZONTAL INFERIOR ===== */
.fm-tour__scrubber {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 4px;
}

.fm-tour__scrubber-track {
  position: relative;
  height: 18px;
  display: flex;
  align-items: center;
  cursor: pointer;
  touch-action: none;
}

.fm-tour__scrubber-rail {
  position: relative;
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: var(--tour-rail-line);
  transition: height 0.2s ease;
}

.fm-tour__scrubber.is-autoplaying .fm-tour__scrubber-rail {
  height: 4px;
}

.fm-tour__scrubber-fill {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #1d169c 0%, #6366f1 100%);
  transition: width 0.22s ease;
}

.fm-tour--dark .fm-tour__scrubber-fill {
  background: linear-gradient(90deg, #6366f1 0%, #a5b4fc 100%);
}

.fm-tour__scrubber.is-autoplaying .fm-tour__scrubber-fill {
  transition: none;
  background-image: linear-gradient(90deg, #1d169c 0%, #818cf8 50%, #1d169c 100%);
  background-size: 200% 100%;
  animation: fm-scrubber-loading 1.6s linear infinite;
}

.fm-tour--dark .fm-tour__scrubber.is-autoplaying .fm-tour__scrubber-fill {
  background-image: linear-gradient(90deg, #6366f1 0%, #c7d2fe 50%, #6366f1 100%);
}

.fm-tour__scrubber-knob {
  position: absolute;
  top: 50%;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  background: #ffffff;
  border: 2.5px solid var(--tour-accent-bright);
  box-shadow: 0 0 0 3px var(--tour-accent-soft), 0 0 12px var(--tour-accent-glow);
  transition: left 0.22s ease;
}

.fm-tour__scrubber.is-autoplaying .fm-tour__scrubber-knob {
  transition: none;
  animation: fm-knob-pulse 1.5s ease-in-out infinite;
}

@keyframes fm-scrubber-loading {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

@keyframes fm-rail-loading {
  0% {
    background-position: 0 200%;
  }
  100% {
    background-position: 0 -200%;
  }
}

@keyframes fm-knob-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 3px var(--tour-accent-soft), 0 0 12px var(--tour-accent-glow);
  }
  50% {
    box-shadow: 0 0 0 6px var(--tour-accent-soft), 0 0 18px var(--tour-accent-glow);
  }
}

.fm-tour__scrubber-steps {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
}

.fm-tour__scrubber-step {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--tour-ink-muted);
  font: inherit;
  font-size: 0.78rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.22s ease, background-color 0.22s ease, border-color 0.22s ease;
}

.fm-tour__step-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: var(--tour-accent-bright);
  transform-origin: left center;
  pointer-events: none;
}

.fm-tour__scrubber-step:hover {
  color: var(--tour-ink);
  background: var(--tour-surface-muted);
}

.fm-tour__scrubber-step.is-active {
  color: var(--tour-accent);
  background: var(--tour-accent-soft);
  border-color: color-mix(in srgb, var(--tour-accent) 26%, transparent);
  font-weight: 600;
}

.fm-tour__scrubber-num {
  font-size: 0.7rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  opacity: 0.75;
}

/* ===== TRANSIÇÕES DO ODÔMETRO E COPY ===== */
.fm-odo-up-enter-active,
.fm-odo-up-leave-active,
.fm-odo-down-enter-active,
.fm-odo-down-leave-active {
  transition: transform 0.34s var(--tour-ease), opacity 0.28s ease;
}

.fm-odo-up-enter-from {
  transform: translateY(100%);
  opacity: 0;
}
.fm-odo-up-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}

.fm-odo-down-enter-from {
  transform: translateY(-100%);
  opacity: 0;
}
.fm-odo-down-leave-to {
  transform: translateY(100%);
  opacity: 0;
}

.fm-copy-up-enter-active,
.fm-copy-up-leave-active,
.fm-copy-down-enter-active,
.fm-copy-down-leave-active {
  transition:
    opacity 0.28s ease,
    transform 0.34s var(--tour-ease),
    filter 0.28s ease;
}

.fm-copy-up-enter-from {
  opacity: 0;
  transform: translateY(14px);
  filter: blur(4px);
}
.fm-copy-up-leave-to {
  opacity: 0;
  transform: translateY(-10px);
  filter: blur(3px);
}

.fm-copy-down-enter-from {
  opacity: 0;
  transform: translateY(-14px);
  filter: blur(4px);
}
.fm-copy-down-leave-to {
  opacity: 0;
  transform: translateY(10px);
  filter: blur(3px);
}

/* ===== MODO COMPACTO (Mobile/Tablet <= 1080px OU prefers-reduced-motion: reduce) ===== */
.fm-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.fm-tour__compact-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.fm-tour__compact-scrubber {
  width: 100%;
  height: 4px;
  background: var(--tour-rail-line);
  overflow: hidden;
}

.fm-tour__compact-scrubber-fill {
  height: 100%;
  background: linear-gradient(90deg, #1d169c 0%, #6366f1 100%);
  transition: width 0.22s ease;
}

.fm-tour--dark .fm-tour__compact-scrubber-fill {
  background: linear-gradient(90deg, #6366f1 0%, #a5b4fc 100%);
}

.fm-tour__compact-scrubber.is-autoplaying .fm-tour__compact-scrubber-fill {
  transition: none;
  background-image: linear-gradient(90deg, #1d169c 0%, #818cf8 50%, #1d169c 100%);
  background-size: 200% 100%;
  animation: fm-scrubber-loading 1.6s linear infinite;
}

.fm-tour--dark .fm-tour__compact-scrubber.is-autoplaying .fm-tour__compact-scrubber-fill {
  background-image: linear-gradient(90deg, #6366f1 0%, #c7d2fe 50%, #6366f1 100%);
}

.fm-tour__compact {
  width: 100%;
  max-width: 920px;
  margin: 0 auto;
  padding: clamp(44px, 7vw, 68px) clamp(14px, 3.5vw, 24px);
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.fm-tour__compact-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fm-tour__compact-subtitle {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.5;
  color: var(--tour-ink-muted);
}

/* Pills roláveis sem quebrar largura da página */
.fm-tour__pills-wrap {
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  padding-bottom: 2px;
  padding-right: 18px;
  mask-image: linear-gradient(to right, #000 0%, #000 88%, transparent 100%);
  -webkit-mask-image: linear-gradient(to right, #000 0%, #000 88%, transparent 100%);
}

.fm-tour__pills-wrap::-webkit-scrollbar {
  display: none;
}

.fm-tour__pills {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: min-content;
}

.fm-tour__pill {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 42px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid var(--tour-border);
  background: var(--tour-surface);
  color: var(--tour-ink-muted);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}

.fm-tour__pill.is-active {
  background: #1d169c;
  border-color: #1d169c;
  color: #ffffff;
}

.fm-tour--dark .fm-tour__pill.is-active {
  background: #6366f1;
  border-color: #6366f1;
  color: #ffffff;
}

.fm-tour__compact-browser {
  width: 100%;
  border-radius: 14px;
  background: var(--tour-surface);
  box-shadow: var(--tour-browser-shadow);
  overflow: hidden;
}

.fm-tour__browser-bar--compact {
  height: 30px;
  padding: 0 12px;
  grid-template-columns: 48px 1fr 56px;
}

.fm-tour__compact-counter {
  justify-self: end;
  font-size: 0.68rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--tour-ink-muted);
  white-space: nowrap;
}

.fm-tour__compact-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  background: #0f111a;
  overflow: hidden;
}

/* ===== PLAYER MOBILE DEDICADO (9:16 grande e legível) ===== */
.fm-tour__compact-video-grid {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  width: 100%;
}

.fm-tour__phone {
  width: min(100%, 384px);
  border-radius: 22px;
  background: #141622;
  border: 1px solid rgba(165, 180, 252, 0.22);
  box-shadow: var(--tour-browser-shadow);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.fm-tour__phone-bar {
  height: 34px;
  padding: 0 14px;
  display: grid;
  grid-template-columns: 44px 1fr 44px;
  align-items: center;
  background: #1b1d2b;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  color: #cfd5eb;
}

.fm-tour__phone-notch {
  width: 28px;
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
}

.fm-tour__phone-label {
  justify-self: center;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.76rem;
  font-weight: 600;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.fm-tour__phone-counter {
  justify-self: end;
  font-size: 0.68rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #a5b4fc;
}

.fm-tour__phone-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 9 / 16;
  background: #0f111a;
  overflow: hidden;
}

.fm-tour__phone-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px 12px;
  background: #181a27;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.fm-tour__video-slider {
  position: relative;
  height: 20px;
  display: flex;
  align-items: center;
  cursor: pointer;
  touch-action: none;
}

.fm-tour__video-slider-rail {
  position: relative;
  width: 100%;
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
}

.fm-tour__video-slider-fill {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #6366f1 0%, #a5b4fc 100%);
}

.fm-tour__video-slider-knob {
  position: absolute;
  top: 50%;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  transform: translate(-50%, -50%);
  background: #ffffff;
  border: 2.5px solid #818cf8;
  box-shadow: 0 0 10px rgba(129, 140, 248, 0.65);
}

.fm-tour__phone-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.fm-tour__video-timer--mobile {
  color: #cbd5e1;
  font-size: 0.74rem;
}

.fm-tour__fullscreen-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 36px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.06);
  color: #f1f5f9;
  font: inherit;
  font-size: 0.76rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.fm-tour__fullscreen-pill:hover {
  background: rgba(129, 140, 248, 0.22);
  border-color: rgba(165, 180, 252, 0.42);
}

@media (min-width: 740px) {
  .fm-tour__compact-video-grid {
    display: grid;
    grid-template-columns: minmax(290px, 344px) minmax(0, 1fr);
    align-items: start;
    gap: 22px;
  }

  .fm-tour__phone {
    width: 100%;
  }
}

.fm-tour__compact-card {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  border-radius: 16px;
  background: var(--tour-surface);
  border: 1px solid var(--tour-border);
}

.fm-tour__compact-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: nowrap;
  gap: 10px;
}

.fm-tour__compact-meta-right {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.fm-tour__compact-step {
  font-size: 0.8rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--tour-ink-muted);
}

.fm-tour__compact-title {
  margin: 0;
  font-size: clamp(1.25rem, 3.8vw, 1.55rem);
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.2;
  color: var(--tour-ink);
}

.fm-tour__compact-desc {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.55;
  color: var(--tour-ink-muted);
}

.fm-tour__compact-list {
  list-style: none;
  margin: 2px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.fm-tour__compact-list li {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.88rem;
  font-weight: 500;
  color: var(--tour-ink);
}

.fm-tour__compact-check {
  flex: 0 0 22px;
  height: 22px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--tour-accent-soft);
  color: var(--tour-accent);
}

.fm-tour__compact-nav {
  margin-top: 6px;
  padding-top: 14px;
  border-top: 1px solid var(--tour-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.fm-tour__nav-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 44px;
  padding: 0 14px;
  border-radius: 12px;
  font: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.2s ease, background-color 0.2s ease;
}

.fm-tour__nav-btn:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.fm-tour__nav-btn--ghost {
  background: var(--tour-surface-muted);
  border: 1px solid var(--tour-border);
  color: var(--tour-ink);
}

.fm-tour__nav-btn--primary {
  background: #1d169c;
  border: 1px solid #1d169c;
  color: #ffffff;
}

.fm-tour--dark .fm-tour__nav-btn--primary {
  background: #6366f1;
  border-color: #6366f1;
}

.fm-tour__compact-dots {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.fm-tour__compact-dots i {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--tour-rail-line);
  transition: width 0.22s ease, background-color 0.22s ease;
}

.fm-tour__compact-dots i.is-active {
  width: 18px;
  background: var(--tour-accent-bright);
}

/* Foco acessível visível */
.fm-tour button:focus-visible {
  outline: 2px solid var(--tour-accent-bright);
  outline-offset: 2px;
}

@media (max-width: 440px) {
  .fm-tour__compact-dots {
    display: none;
  }

  .fm-tour__nav-btn {
    flex: 1 1 0;
    min-height: 44px;
    padding: 0 12px;
  }
}

/* Ajustes finos para telas intermediárias (1081px–1240px) */
@media (max-width: 1240px) and (min-width: 1081px) {
  .fm-tour__stage {
    grid-template-columns: minmax(250px, 300px) minmax(0, 1fr) 38px;
    gap: 18px;
  }

  .fm-tour__scrubber-label {
    display: none;
  }
}

/* Respeita prefers-reduced-motion: reduce */
@media (prefers-reduced-motion: reduce) {
  .fm-tour *,
  .fm-tour *::before,
  .fm-tour *::after {
    transition: none !important;
    animation: none !important;
  }
}
</style>
