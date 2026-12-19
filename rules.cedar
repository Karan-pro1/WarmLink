permit(principal, action == Action::"claim", resource)
when { context.open && context.needed };
permit(principal, action == Action::"deliver", resource)
when { context.mine && context.needed && !context.done };
permit(principal, action == Action::"release", resource)
when { context.mine && !context.done };
permit(principal == User::"Desk", action == Action::"update", resource);
permit(principal == User::"Donor", action == Action::"donate", resource);
