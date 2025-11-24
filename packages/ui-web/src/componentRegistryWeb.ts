import React from "react";
import { ComponentType, UISchema } from "@sdui/ui-schema";
import {
  PlaceholderBanner,
  PlaceholderButton,
  PlaceholderCard,
  PlaceholderForm,
  PlaceholderHero,
  PlaceholderHeroCompact,
  PlaceholderInput,
  PlaceholderList,
  PlaceholderListV2,
  PlaceholderScreen,
  PlaceholderSection,
  PlaceholderTile,
  PlaceholderBentoGrid,
  PlaceholderBentoGridItem,
  PlaceholderAttractButton,
  PlaceholderHoldButton,
  PlaceholderLoader,
  PlaceholderCurrencyTransfer,
  PlaceholderProfileDropdown,
  PlaceholderToolbar,
  PlaceholderSmoothTab,
  PlaceholderSmoothDrawer
} from "./components";
import { trackAction } from "./analyticsClient";
import { AnalyticsClient } from "./analytics";

export type WebComponentRegistry = Partial<Record<ComponentType | string, (props: any) => any>>;

type AnalyticsProps = {
  analytics?: AnalyticsClient;
  schema?: UISchema;
  componentId?: string;
};

function trackableButton(props: AnalyticsProps & React.ComponentProps<typeof PlaceholderButton>) {
  const { analytics, schema, componentId, onClick, data: _data, ...rest } = props;
  const handleClick = (...args: unknown[]) => {
    const [event] = args;
    onClick?.(event as any);
    if (analytics && schema) {
      trackAction(analytics, schema, componentId ?? rest.id ?? "button", "action_click");
    }
  };
  return React.createElement(PlaceholderButton, { ...rest, onClick: handleClick });
}

function trackableAttractButton(props: AnalyticsProps & React.ComponentProps<typeof PlaceholderAttractButton>) {
  const { analytics, schema, componentId, onClick, data: _data, ...rest } = props;
  const handleClick = (...args: unknown[]) => {
    const [event] = args;
    onClick?.(event as any);
    if (analytics && schema) {
      trackAction(analytics, schema, componentId ?? rest.id ?? "attract_button", "action_click");
    }
  };
  return React.createElement(PlaceholderAttractButton, { ...rest, onClick: handleClick });
}

function trackableHoldButton(props: AnalyticsProps & React.ComponentProps<typeof PlaceholderHoldButton>) {
  const { analytics, schema, componentId, onClick, data: _data, ...rest } = props;
  const handleClick = (...args: unknown[]) => {
    const [event] = args;
    onClick?.(event as any);
    if (analytics && schema) {
      trackAction(analytics, schema, componentId ?? rest.id ?? "hold_button", "action_click");
    }
  };
  return React.createElement(PlaceholderHoldButton, { ...rest, onClick: handleClick });
}

function trackableForm(props: AnalyticsProps & React.ComponentProps<typeof PlaceholderForm>) {
  const { analytics, schema, componentId, onSubmit, data: _data, ...rest } = props;
  const handleSubmit = (...args: unknown[]) => {
    const [event] = args;
    onSubmit?.(event as any);
    if (analytics && schema) {
      trackAction(analytics, schema, componentId ?? rest.id ?? "form", "action_submit");
    }
  };
  return React.createElement(PlaceholderForm, { ...rest, onSubmit: handleSubmit });
}

function trackableInput(props: AnalyticsProps & React.ComponentProps<typeof PlaceholderInput>) {
  const { analytics, schema, componentId, onBlur, onChange, data: _data, ...rest } = props;
  const track = (name: string) => {
    if (analytics && schema) {
      trackAction(analytics, schema, componentId ?? rest.id ?? "input", name);
    }
  };
  const handleBlur = (...args: unknown[]) => {
    const [event] = args;
    onBlur?.(event as any);
    track("action_blur");
  };
  const handleChange = (...args: unknown[]) => {
    const [event] = args;
    onChange?.(event as any);
    track("action_change");
  };
  return React.createElement(PlaceholderInput, { ...rest, onBlur: handleBlur, onChange: handleChange });
}

// Semantic component types → simple placeholder implementations.
export const componentRegistryWeb: WebComponentRegistry = {
  screen: PlaceholderScreen,
  section: PlaceholderSection,
  hero: PlaceholderHero,
  hero_compact: PlaceholderHeroCompact,
  button: trackableButton,
  attract_button: trackableAttractButton,
  hold_button: trackableHoldButton,
  list: PlaceholderList,
  list_v2: PlaceholderListV2,
  tile: PlaceholderTile,
  banner: PlaceholderBanner,
  card: PlaceholderCard,
  form: trackableForm,
  input: trackableInput,
  bento_grid: PlaceholderBentoGrid,
  bento_grid_item: PlaceholderBentoGridItem,
  loader: PlaceholderLoader,
  currency_transfer: PlaceholderCurrencyTransfer,
  profile_dropdown: PlaceholderProfileDropdown,
  toolbar: PlaceholderToolbar,
  smooth_tab: PlaceholderSmoothTab,
  smooth_drawer: PlaceholderSmoothDrawer
};
