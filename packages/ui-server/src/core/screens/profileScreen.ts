import { defineScreen } from "../../dsl/defineScreen";
import { UIComponentNode, UIDatapointConfig } from "@sdui/ui-schema";

export const profileScreenDefinition = defineScreen("profile", async ({ c, when, flag, supports, bindings, context }) => {
  const showEdit = await flag("flag_profile_edit", true);
  const supportsForm = await supports("form");

  const children: UIComponentNode[] = [
    c("toolbar", { title: "Profile" }, [
      c("profile_dropdown", { id: "profile_summary" }, [], { source: "PROFILE_DETAILS" })
    ]),
    c("bento_grid", { columns: 2 }, [
      c("bento_grid_item", {
        id: "profile_status",
        eyebrow: "Status",
        title: "Premium",
        description: "Loyalty rewards unlocked"
      }),
      c("bento_grid_item", {
        id: "profile_security",
        title: "Security",
        description: "2FA enabled",
        tone: "accent",
        ctaLabel: "Manage"
      })
    ]),
    c("smooth_drawer", { title: "Account details", subtitle: "Loaded from bindings" }, [
      c("card", { id: "profile_card" }, [
        c("tile", { id: "profile_name", label: "Name", field: "name" }, [], { source: "PROFILE_DETAILS" }),
        c("tile", { id: "profile_email", label: "Email", field: "email" }, [], { source: "PROFILE_DETAILS" })
      ])
    ]),
    when(
      showEdit && supportsForm,
      c("section", { title: "Edit profile" }, [
        c("form", { id: "profile_form" }, [
          c("input", { id: "input_name", name: "name", label: "Name" }),
          c("input", { id: "input_email", name: "email", label: "Email" }),
          c("hold_button", { id: "btn_save", label: "Hold to save", hint: "Secure save" })
        ])
      ])
    ) as UIComponentNode | null
  ].filter(Boolean) as UIComponentNode[];

  const dataBindings = bindings<UIDatapointConfig>({
    PROFILE_DETAILS: {
      fallback: { endpoint: "/api/profile/details" },
      byCountry: { BR: { endpoint: "/api/profile/details-br" } }
    }
  });

  return {
    trackingId: `profile_${context.userId ?? "anon"}`,
    dataBindings,
    layout: c("screen", {}, children)
  };
});
