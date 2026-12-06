import React from 'react';
import {
  BookOpen,
  Compass,
  Cpu,
  Crown,
  FileCheck,
  Globe,
  Landmark,
  Scale,
  ScrollText,
  Shield,
  Sun,
  Trophy,
} from 'lucide-react';

interface SectionIconProps {
  name: string;
  className?: string;
}

export const SectionIcon: React.FC<SectionIconProps> = ({ name, className = 'w-5 h-5' }) => {
  switch (name) {
    case 'Landmark':
      return <Landmark className={className} />;
    case 'ScrollText':
      return <ScrollText className={className} />;
    case 'Compass':
      return <Compass className={className} />;
    case 'Sun':
      return <Sun className={className} />;
    case 'Globe':
      return <Globe className={className} />;
    case 'Crown':
      return <Crown className={className} />;
    case 'Shield':
      return <Shield className={className} />;
    case 'Scale':
      return <Scale className={className} />;
    case 'Cpu':
      return <Cpu className={className} />;
    case 'Trophy':
      return <Trophy className={className} />;
    case 'FileCheck':
      return <FileCheck className={className} />;
    default:
      return <BookOpen className={className} />;
  }
};
