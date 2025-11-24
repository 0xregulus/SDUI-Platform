import { ComponentType } from "@sdui/ui-schema";
import {
  NativeBanner,
  NativeButton,
  NativeCard,
  NativeForm,
  NativeHero,
  NativeHeroCompact,
  NativeInput,
  NativeList,
  NativeListV2,
  NativeScreen,
  NativeSection,
  NativeTile,
  NativeBentoGrid,
  NativeBentoGridItem,
  NativeAttractButton,
  NativeHoldButton,
  NativeLoader,
  NativeCurrencyTransfer,
  NativeProfileDropdown,
  NativeToolbar,
  NativeSmoothTab,
  NativeSmoothDrawer
} from "./components";

export type NativeComponentRegistry = Partial<Record<ComponentType | string, (props: any) => any>>;

export const componentRegistryNative: NativeComponentRegistry = {
  screen: NativeScreen,
  section: NativeSection,
  hero: NativeHero,
  hero_compact: NativeHeroCompact,
  button: NativeButton,
  list: NativeList,
  list_v2: NativeListV2,
  tile: NativeTile,
  banner: NativeBanner,
  card: NativeCard,
  form: NativeForm,
  input: NativeInput,
  bento_grid: NativeBentoGrid,
  bento_grid_item: NativeBentoGridItem,
  attract_button: NativeAttractButton,
  hold_button: NativeHoldButton,
  loader: NativeLoader,
  currency_transfer: NativeCurrencyTransfer,
  profile_dropdown: NativeProfileDropdown,
  toolbar: NativeToolbar,
  smooth_tab: NativeSmoothTab,
  smooth_drawer: NativeSmoothDrawer
};
