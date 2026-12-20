permit(principal, action == Action::"claim", resource)
when { context.open && context.needed };
permit(principal, action == Action::"deliver", resource)
when { context.mine && context.carrying && context.needed && !context.done && !context.pending };
permit(principal, action == Action::"release", resource)
when { context.mine && !context.carrying && !context.done && !context.pending };
permit(principal == User::"Desk", action == Action::"update", resource);
permit(principal == User::"Donor", action == Action::"donate", resource);
permit(principal == User::"Desk", action == Action::"confirm", resource)
when { context.pending && context.sameSite && context.needed && !context.done };

permit(principal, action == Action::"pickup", resource)
when { context.mine && !context.carrying && !context.pending && !context.done && context.needed };
permit(principal, action == Action::"redirect", resource)
when { context.stranded && context.needed };
permit(principal, action == Action::"return", resource)
when { context.stranded };
permit(principal, action == Action::"report", resource)
when { context.assigned && (context.mine || context.stranded) && !context.done && !context.reported };
permit(principal == User::"Desk", action == Action::"resolve", resource)
when { context.assigned && context.reported && !context.done };
