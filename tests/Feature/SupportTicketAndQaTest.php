<?php

use App\Mail\TicketRepliedMail;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductQuestion;
use App\Models\ProductVariation;
use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Support\Facades\Mail;

test('product question starts unpublished and auto-publishes when answered by admin', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $category = Category::factory()->create(['is_active' => true]);
    $product = Product::factory()->create(['category_id' => $category->id, 'is_active' => true]);
    ProductVariation::factory()->create(['product_id' => $product->id, 'price' => 50000, 'is_active' => true]);

    $this->post(route('products.questions.store', $product), [
        'asker_name' => 'Rudi',
        'question' => 'Apakah template ini bisa dipakai di HP?',
    ])->assertRedirect()->assertSessionHas('success');

    $question = ProductQuestion::where('product_id', $product->id)->firstOrFail();
    expect($question->is_published)->toBeFalse();

    // Not shown on public product page before answered
    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('product.questions', 0));

    // Admin answers -> automatically published
    $this->actingAs($admin)->patch(route('admin.questions.answer', $question), [
        'answer' => 'Bisa, cukup gunakan aplikasi Google Sheets di Android atau iOS.',
    ])->assertRedirect()->assertSessionHas('success');

    expect($question->fresh()->is_published)->toBeTrue();

    $this->get(route('products.show', $product->slug))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('product.questions', 1));
});

test('member can create support ticket and staff reply notifies member by email', function () {
    Mail::fake();

    $member = User::factory()->create(['role' => 'member']);
    $otherMember = User::factory()->create(['role' => 'member']);
    $support = User::factory()->create(['role' => 'order_support']);

    $this->actingAs($member)->post(route('member.tickets.store'), [
        'subject' => 'Kendala akses Google Drive',
        'message' => 'Saya belum menerima akses folder Google Drive setelah pembayaran lunas.',
    ])->assertRedirect();

    $ticket = SupportTicket::where('user_id', $member->id)->firstOrFail();
    expect($ticket->status)->toBe('open')
        ->and($ticket->replies()->count())->toBe(1);

    // Other member cannot view this ticket
    $this->actingAs($otherMember)->get(route('member.tickets.show', $ticket))
        ->assertForbidden();

    // Support staff replies
    $this->actingAs($support)->post(route('admin.tickets.reply', $ticket), [
        'message' => 'Izin akses Google Drive sudah kami sinkronkan ulang, silakan cek email Anda.',
    ])->assertRedirect()->assertSessionHas('success');

    expect($ticket->fresh()->status)->toBe('answered')
        ->and($ticket->replies()->count())->toBe(2);

    Mail::assertQueued(TicketRepliedMail::class, 1);
});
