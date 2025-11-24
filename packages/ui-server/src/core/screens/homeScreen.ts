import { defineScreen } from "../../dsl/defineScreen";
import { UIComponentNode, UIDatapointConfig } from "@sdui/ui-schema";

export const homeScreenDefinition = defineScreen("home", async ({ c, when, flag, experiment, rollout, supports, bindings, context }) => {
  const heroVariant = await experiment("exp_home_hero", "A");
  const showQuickActions = await flag("flag_home_quick_actions", false);
  const listVariant = await rollout("home_list_layout", "v1");
  const supportsListV2 = await supports("list_v2");
  const listType = listVariant === "v2" && supportsListV2 ? "list_v2" : "list";

  const children: UIComponentNode[] = [
    c("toolbar", { title: "Home" }, [
      c("profile_dropdown", { name: context.userId ? `Hello, ${context.userId}` : "Hello there", subtitle: "Premium", initials: "HT" })
    ]),
    c("bento_grid", { columns: 2 }, [
      c("bento_grid_item", {
        id: "balance_tile",
        eyebrow: "Total balance",
        title: "$12,480.00",
        description: "Available across accounts"
      }),
      c("bento_grid_item", {
        id: "rewards_tile",
        title: "Rewards",
        description: "2.4k points",
        tone: "accent",
        ctaLabel: "Redeem"
      })
    ]),
    when(
      showQuickActions,
      c("section", { title: "Quick actions" }, [
        c("attract_button", { id: "btn_send", label: "Send money" }),
        c("hold_button", { id: "btn_request", label: "Request payment", hint: "Hold to confirm" })
      ])
    ) as UIComponentNode | null,
    c("section", { title: "Recent activity" }, [
      c(listType, { id: "recent_activity" }, [], { source: "RECENT_TRANSACTIONS" })
    ])
  ].filter(Boolean) as UIComponentNode[];

  const variants = {
    exp_home_hero: heroVariant,
    home_list_layout: listVariant
  };

  const dataBindings = bindings<UIDatapointConfig>(
    {
      RECENT_TRANSACTIONS: {
        fallback: { endpoint: "/api/transactions/recent" },
        byVariant: { "home_list_layout:v2": { endpoint: "/api/transactions/recent_v2" } },
        byCountry: { BR: { endpoint: "/api/transactions/recent_br" } }
      }
    },
    variants
  );

  return {
    trackingId: `home_${heroVariant}_${listVariant}`,
    experiments: variants,
    dataBindings,
    layout: c("screen", {}, children)
  };
});
