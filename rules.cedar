permit(principal, action == Action::"claim", resource)
when { context.open && context.needed };
permit(principal, action == Action::"deliver", resource)
when { context.mine && context.needed && !context.done && !context.pending };
permit(principal, action == Action::"release", resource)
when { context.mine && !context.done && !context.pending };
permit(principal == User::"Desk", action == Action::"update", resource);
permit(principal == User::"Donor", action == Action::"donate", resource);
permit(principal == User::"Desk", action == Action::"confirm", resource)
when { context.pending && context.sameSite && context.needed && !context.done };
