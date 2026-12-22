import { Image } from 'expo-image';
import { useId } from 'react';
import {
  Activity, ArrowRight, Bell, CalendarCheck, CalendarPlus, Footprints, Link2, RefreshCw, BookOpen, Dices, Calendar, Droplet, Pencil, Smartphone, Smile, Target, Trash2, Users, ChartColumn, Check, ChevronLeft, ChevronRight, Dumbbell, Flame, Gift, Heart, House, Lock, MapPin, Minus,
  Moon, NotebookPen, Pause, Play, Plus, RotateCcw, ScanLine, Search, Settings, Share2, SkipForward, SlidersHorizontal, Sparkles, Timer,
  Trophy, UserRound, Utensils, X, Map as MapIcon, Navigation, Music, Ticket, Leaf, Palette, Zap, Compass, Clock, List, LocateFixed, Ellipsis, Globe, HeartHandshake, Sun, Sunset, BellOff, Camera, Mic, Send, Image as ImageIcon, Flag, Ban, Snowflake, UserPlus, MessageCircle, Square, Copy,
  Goal, Volleyball, Waves, Trees, Drama, CircleDot,
} from 'lucide-react-native';
import { View, type ColorValue } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTween } from '@/components/motion';
import { colors } from '@/theme';
import { tr } from '@/i18n/tr';

const icon = require('../../assets/brand/icon-512.png');
const wordmark = require('../../assets/brand/wordmark.png');
const coach = require('../../assets/brand/coach.webp');

export function AppIcon({ size = 44 }: { size?: number }) {
  return <Image source={icon} style={{ width: size, height: size, borderRadius: size * 0.23 }} contentFit="cover" accessibilityLabel={tr('Liberate')} />;
}

/**
 * Logo du coach : le papillon de Liberate dans une bulle de verre (dessin source : assets/brand/coach.svg).
 * Purement visuel : c'est le bouton ou le texte à côté qui porte le nom.
 */
export function CoachLogo({ size = 36 }: { size?: number }) {
  return <Image source={coach} style={{ width: size, height: size }} contentFit="contain" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />;
}

/** Le wordmark est noir sur transparent ; tintColor permet de le passer en blanc si besoin. */
export function Wordmark({ height = 40, color = colors.ink }: { height?: number; color?: string }) {
  return (
    <Image
      source={wordmark}
      style={{ height, width: (height * 571) / 120 }}
      contentFit="contain"
      tintColor={color}
      accessibilityLabel={tr('Liberate')}
    />
  );
}

/** Anneau de progression du niveau. */
export function Ring({ size = 128, stroke = 10, value, children }: { size?: number; stroke?: number; value: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = useTween(Math.max(0, Math.min(1, value)), 900);
  // Identifiant unique : sur le web, un dégradé partagé avec un écran masqué ne s'affiche plus.
  const gid = 'ring' + useId().replace(/:/g, '');
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.brandLight} />
            <Stop offset="1" stopColor={colors.brand} />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.ringTrack} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#${gid})`}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - v)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

/** Pictogrammes : jeu Lucide (trait 2 px, coins arrondis), derrière une API stable. */
const ICONS = {
  today: House,
  journal: NotebookPen,
  progress: ChartColumn,
  profile: UserRound,
  flame: Flame,
  spark: Sparkles,
  check: Check,
  back: ChevronLeft,
  next: ChevronRight,
  plus: Plus,
  minus: Minus,
  lock: Lock,
  pin: MapPin,
  search: Search,
  scan: ScanLine,
  heart: Heart,
  arrow: ArrowRight,
  settings: Settings,
  dumbbell: Dumbbell,
  timer: Timer,
  bell: Bell,
  calendar: Calendar,
  filters: SlidersHorizontal,
  close: X,
  pause: Pause,
  play: Play,
  skip: SkipForward,
  share: Share2,
  trophy: Trophy,
  moon: Moon,
  food: Utensils,
  reset: RotateCcw,
  gift: Gift,
  droplet: Droplet,
  book: BookOpen,
  smile: Smile,
  users: Users,
  phone: Smartphone,
  target: Target,
  pencil: Pencil,
  trash: Trash2,
  dice: Dices,
  steps: Footprints,
  activity: Activity,
  calendarAdd: CalendarPlus,
  calendarOk: CalendarCheck,
  refresh: RefreshCw,
  link: Link2,
  map: MapIcon,
  navigate: Navigation,
  music: Music,
  ticket: Ticket,
  leaf: Leaf,
  palette: Palette,
  bolt: Zap,
  compass: Compass,
  clock: Clock,
  list: List,
  locate: LocateFixed,
  goal: Goal,
  ball: Volleyball,
  waves: Waves,
  trees: Trees,
  drama: Drama,
  racket: CircleDot,
  more: Ellipsis,
  globe: Globe,
  sun: Sun,
  sunset: Sunset,
  bellOff: BellOff,
  camera: Camera,
  mic: Mic,
  send: Send,
  image: ImageIcon,
  flag: Flag,
  ban: Ban,
  snowflake: Snowflake,
  userPlus: UserPlus,
  chat: MessageCircle,
  swap: RefreshCw,
  stop: Square,
  copy: Copy,
  couple: HeartHandshake,
} as const;
export type GlyphName = keyof typeof ICONS;

export function Glyph({ name, size = 24, color: colorProp = colors.ink, filled, strokeWidth = 2 }: { name: GlyphName; size?: number; color?: ColorValue; filled?: boolean; strokeWidth?: number }) {
  const color = typeof colorProp === 'string' ? colorProp : colors.ink;
  const I = ICONS[name];
  const fill = filled ?? (name === 'flame' || name === 'spark' || name === 'bolt');
  return <I size={size} color={color} strokeWidth={strokeWidth} fill={fill ? color : 'none'} />;
}

/** Pictogrammes des badges (blancs sur pastille de couleur). */
export function BadgeGlyph({ id, size = 17 }: { id: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {id === 'flamme' && <Path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 2 3 1-2 1-5 1-7z" fill="#fff" />}
      {id === 'eclair' && <Path d="M13 2 5 14h6l-1 8 8-12h-6z" fill="#fff" />}
      {id === 'coeur' && <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="#fff" />}
      {id === 'papillon-dore' && (
        <Path d="M8 5a4 4 0 1 0 3.5 6A3 3 0 1 0 9.5 18 3 3 0 0 0 12 13a3 3 0 0 0 2.5 5 3 3 0 1 0-2-7A4 4 0 1 0 16 5c-2 0-3.5 2-4 4-.5-2-2-4-4-4z" fill="#fff" />
      )}
    </Svg>
  );
}
