import { defineScreen } from "../../dsl/defineScreen";
import { UIComponentNode } from "@sdui/ui-schema";

export const showcaseScreenDefinition = defineScreen("showcase", async ({ c, supports }) => {
  const supportsListV2 = await supports("list_v2");
  const listType = supportsListV2 ? "list_v2" : "list";

  const children: UIComponentNode[] = [
    c("toolbar", { title: "Showcase" }, [
      c("profile_dropdown", { name: "Taylor Jensen", subtitle: "Product Designer" })
    ]),
    c("bento_grid", { columns: 2 }, [
      c("bento_grid_item", { id: "grid_balance", eyebrow: "Balance", title: "$8,120", description: "Main account" }),
      c("bento_grid_item", { id: "grid_spend", title: "Spending", description: "This week: $640", tone: "accent", ctaLabel: "Insights" })
    ]),
    c("section", { title: "Buttons & Loader" }, [
      c("attract_button", { id: "showcase_attract", label: "Attract action" }),
      c("hold_button", { id: "showcase_hold", label: "Hold to confirm", hint: "Long press" }),
      c("loader", { id: "showcase_loader" })
    ]),
    c("section", { title: "Transfers" }, [
      c(listType, { id: "showcase_transfers", data: { items: [
        { id: "tx-1", title: "Transfer to Jane", subtitle: "Today", amount: "-$120", direction: "out", badge: "Priority" },
        { id: "tx-2", title: "Salary", subtitle: "Yesterday", amount: "+$2,400", direction: "in" }
      ] } })
    ]),
    c("smooth_tab", { id: "showcase_tabs", tabs: [{ id: "tab1", label: "Cards" }, { id: "tab2", label: "Rewards" }] }, [
      c("card", { id: "card_showcase", title: "Coconut Card", description: "Tap to manage your virtual and physical cards." })
    ]),
    c("smooth_drawer", { title: "Drawer", subtitle: "Great for contextual info" }, [
      c("currency_transfer", { id: "drawer_transfer", title: "Pending transfer", subtitle: "Clears tomorrow", amount: "-$80", direction: "out" })
    ])
  ];

  return {
    trackingId: "showcase_screen",
    layout: c("screen", {}, children)
  };
});
