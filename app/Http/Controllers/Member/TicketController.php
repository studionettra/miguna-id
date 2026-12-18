<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class TicketController extends Controller
{
    public function index(): Response
    {
        $user = Auth::user();

        $tickets = SupportTicket::query()
            ->with(['order:id,order_number', 'product:id,title'])
            ->where('user_id', $user->id)
            ->latest('updated_at')
            ->paginate(10);

        $orders = $user->orders()->latest()->take(20)->get(['id', 'order_number']);
        $products = $user->entitlements()->with('product:id,title')->active()->get()
            ->pluck('product')->filter()->unique('id')->values();

        return Inertia::render('Member/Tickets/Index', [
            'tickets' => $tickets,
            'orders' => $orders,
            'products' => $products,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = Auth::user();

        $validated = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'message' => ['required', 'string', 'min:10', 'max:3000'],
            'order_id' => ['nullable', 'integer', 'exists:orders,id'],
            'product_id' => ['nullable', 'integer', 'exists:products,id'],
            'priority' => ['nullable', 'in:normal,high'],
        ]);

        if (! empty($validated['order_id'])) {
            abort_unless($user->orders()->whereKey((int) $validated['order_id'])->exists(), 403);
        }

        do {
            $ticketNumber = 'TKT-'.now()->format('ymd').'-'.Str::upper(Str::random(5));
        } while (SupportTicket::where('ticket_number', $ticketNumber)->exists());

        $ticket = SupportTicket::create([
            'ticket_number' => $ticketNumber,
            'user_id' => $user->id,
            'order_id' => $validated['order_id'] ?? null,
            'product_id' => $validated['product_id'] ?? null,
            'subject' => trim($validated['subject']),
            'status' => 'open',
            'priority' => $validated['priority'] ?? 'normal',
            'last_replied_at' => now(),
        ]);

        SupportTicketReply::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => $user->id,
            'message' => trim($validated['message']),
            'is_staff' => false,
        ]);

        return redirect()->route('member.tickets.show', $ticket->id)
            ->with('success', "Tiket bantuan #{$ticket->ticket_number} berhasil dibuat.");
    }

    public function show(SupportTicket $ticket): Response
    {
        abort_if($ticket->user_id !== Auth::id(), 403);

        $ticket->load(['order:id,order_number', 'product:id,title,slug', 'replies.user:id,name,role']);

        return Inertia::render('Member/Tickets/Show', [
            'ticket' => $ticket,
        ]);
    }

    public function reply(Request $request, SupportTicket $ticket): RedirectResponse
    {
        abort_if($ticket->user_id !== Auth::id(), 403);

        if ($ticket->status === 'closed') {
            return back()->with('error', 'Tiket ini sudah ditutup.');
        }

        $validated = $request->validate([
            'message' => ['required', 'string', 'min:3', 'max:3000'],
        ]);

        SupportTicketReply::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => Auth::id(),
            'message' => trim($validated['message']),
            'is_staff' => false,
        ]);

        $ticket->update([
            'status' => 'open',
            'last_replied_at' => now(),
        ]);

        return back()->with('success', 'Balasan Anda telah dikirim.');
    }

    public function close(SupportTicket $ticket): RedirectResponse
    {
        abort_if($ticket->user_id !== Auth::id(), 403);

        $ticket->update(['status' => 'closed']);

        return back()->with('success', 'Tiket bantuan telah ditutup.');
    }
}
