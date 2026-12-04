import type { SvgIconComponent } from '@mui/icons-material';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded';
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded';
import CampaignRoundedIcon from '@mui/icons-material/CampaignRounded';
import RestaurantMenuRoundedIcon from '@mui/icons-material/RestaurantMenuRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import QueryStatsRoundedIcon from '@mui/icons-material/QueryStatsRounded';
import TuneRoundedIcon from '@mui/icons-material/TuneRounded';
import type { Portal } from './auth';

export interface PortalConfig {
  /** Name of the portal, used in the badge, page title and headings. */
  label: string;
  icon: SvgIconComponent;
  /** Two-line headline on the brand panel; the second line gets the gold gradient. */
  headline: [string, string];
  description: string;
  highlights: { icon: SvgIconComponent; title: string; text: string }[];
  loginPath: string;
  dashboardPath: string;
}

export const PORTALS: Record<Portal, PortalConfig> = {
  merchant: {
    label: 'Merchant Portal',
    icon: StorefrontRoundedIcon,
    headline: ['Your restaurant’s growth,', 'in one place.'],
    description:
      'Sign in to see how your outlets are performing online and what the Juno team is working on for you.',
    highlights: [
      {
        icon: InsightsRoundedIcon,
        title: 'Orders & revenue',
        text: 'Follow trends across Swiggy, Zomato and your own channels.',
      },
      {
        icon: RestaurantMenuRoundedIcon,
        title: 'Menu & listings',
        text: 'Keep an eye on how your menu and listings are performing.',
      },
      {
        icon: CampaignRoundedIcon,
        title: 'Campaign results',
        text: 'See what every offer and ad is bringing in.',
      },
    ],
    loginPath: '/merchant',
    dashboardPath: '/merchant/dashboard',
  },
  admin: {
    label: 'Admin Console',
    icon: AdminPanelSettingsRoundedIcon,
    headline: ['Every merchant account,', 'one console.'],
    description:
      'Sign in to manage merchant accounts, monitor performance across outlets and keep operations on track.',
    highlights: [
      {
        icon: GroupsRoundedIcon,
        title: 'Merchant accounts',
        text: 'Onboard, update and support every restaurant partner.',
      },
      {
        icon: QueryStatsRoundedIcon,
        title: 'Cross-account insights',
        text: 'Compare performance across brands, cities and platforms.',
      },
      {
        icon: TuneRoundedIcon,
        title: 'Operations',
        text: 'Track team tasks, launches and campaign schedules.',
      },
    ],
    loginPath: '/admin',
    dashboardPath: '/admin/merchants',
  },
};

export const SUPPORT_PHONE = '9967621552';
export const SUPPORT_EMAIL = 'ashitreyan@junodigital.in';
