import { ART_MANIFEST } from '../data/art-manifest';
import { CLASSES } from '../data/classes';
import type { ClassId, HeroHudSnapshot } from '../sim/types';
import { HintSwitch } from './HintSwitch';

interface TitleScreenProps {
  hud: HeroHudSnapshot;
  onStartClass: (classId: ClassId) => void;
  onContinue: () => void;
  muted: boolean;
  onToggleSound: () => void;
  onSetHints: (on: boolean) => void;
}

const CLASS_CARDS: Array<{ id: ClassId; badge: string; sprite: string; role: string }> = [
  {
    id: 'hearth_warden',
    badge: '⚔️ Hybrid Spellblade',
    sprite: ART_MANIFEST.sprites.heroWarden,
    role: 'Ember Strike · Briar Nova · Starlight Lance',
  },
  {
    id: 'ember_pyromancer',
    badge: '🔥 Ranged Mage',
    sprite: ART_MANIFEST.sprites.heroPyromancer,
    role: 'Cinder Dart · Kindle Ring · Phoenix Mortar',
  },
  {
    id: 'ironbark_knight',
    badge: '🛡️ Briar Bruiser',
    sprite: ART_MANIFEST.sprites.heroKnight,
    role: 'Shield Bash · Thorn Whirlwind · Bastion Slam',
  },
];

export function TitleScreen({ hud, onStartClass, onContinue, muted, onToggleSound, onSetHints }: TitleScreenProps) {
  const hasProgress = hud.level > 1 || hud.bagCount > 0 || hud.hearthDust > 15;

  return (
    <div className="hb-title-overlay" role="dialog" aria-modal="true" aria-label="Hearthbound Title Screen">
      <button type="button" className="hb-mute-btn hb-title-sound" onClick={onToggleSound}>
        {muted ? '🔇' : '🔊'} Sound
      </button>
      <div className="hb-title-panel">
        <div className="hb-title-crest">🔥 ACTS 1 &amp; 2 · MISTY PINEWOOD &amp; SUNKEN LANTERN RUINS</div>
        <h1 className="hb-title-logo">Hearthbound</h1>
        <p className="hb-title-sub">
          Cozy Solo-MMO Action-RPG · 2 Full Acts · Universal Smart Loot · 3 Playable Classes · ☠ Marcus &amp; Bellkeeper Sentinel
        </p>

        {hasProgress && (
          <button type="button" className="hb-continue-btn" onClick={onContinue}>
            Continue Expedition — Lv {hud.level} {hud.name} (✨ {hud.hearthDust} Dust)
          </button>
        )}

        <div className="hb-title-section-label">Choose Your Adventurer (Switch Freely Anytime)</div>
        <div className="hb-title-classes">
          {CLASS_CARDS.map((card) => {
            const cls = CLASSES[card.id];
            const isCurrent = hud.classId === card.id;
            return (
              <button
                key={card.id}
                type="button"
                className={`hb-title-class-card ${isCurrent ? 'is-current' : ''}`}
                onClick={() => onStartClass(card.id)}
              >
                <div className="hb-title-sprite-wrap">
                  <img src={card.sprite} alt={cls.name} />
                </div>
                <span className="hb-title-badge">{card.badge}</span>
                <strong>{cls.name}</strong>
                <p>{cls.blurb}</p>
                <span className="hb-title-kit">{card.role}</span>
              </button>
            );
          })}
        </div>

        <HintSwitch on={hud.hintsOn} onChange={onSetHints} />

        <div className="hb-title-controls">
          <span>WASD / Right-Click Move</span>
          <span>Tab Target</span>
          <span>1–6 Spells &amp; Ultimate</span>
          <span>Space Hop</span>
          <span>C Gear · N Talents &amp; Morphs · B Camp Hub</span>
        </div>
      </div>
    </div>
  );
}
