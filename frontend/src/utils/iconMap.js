import {
  Briefcase,
  Code2,
  Wrench,
  Trophy,
  Presentation,
  Rocket,
  GraduationCap,
  Sparkles,
  BookOpen,
  Lightbulb,
  Globe,
  Cpu,
} from 'lucide-react';

const ICON_MAP = {
  Briefcase,
  Code2,
  Wrench,
  Trophy,
  Presentation,
  Rocket,
  GraduationCap,
  Sparkles,
  BookOpen,
  Lightbulb,
  Globe,
  Cpu,
};

export const getCategoryIcon = (name) => ICON_MAP[name] || Briefcase;

export const AVAILABLE_CATEGORY_ICONS = Object.keys(ICON_MAP);
