<?php

namespace App\Http\Controllers;

use App\Models\Inventory;
use App\Models\Pet;
use App\Services\ShopService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class ShopController extends Controller
{
    public function __construct(private readonly ShopService $shop) {}

    public function index(Request $request): Response
    {
        $user = $request->user();

        $inventory = $user->inventory()
            ->orderBy('item_type')
            ->get()
            ->map(fn (Inventory $row): array => [
                'id' => $row->id,
                'item_type' => $row->item_type,
                'quantity' => $row->quantity,
                'name' => (string) config("shop.items.{$row->item_type}.name", $row->item_type),
                'icon' => (string) config("shop.items.{$row->item_type}.icon", '📦'),
                'effect' => config("shop.items.{$row->item_type}.effect", []),
            ])
            ->filter(fn (array $row): bool => config("shop.items.{$row['item_type']}") !== null)
            ->values();

        $pet = $user->pet()->first();

        return Inertia::render('Shop', [
            'items' => collect($this->shop->items())
                ->map(fn (array $item, string $key): array => ['key' => $key] + $item)
                ->values(),
            'inventory' => $inventory,
            'balance' => (float) $user->balance,
            'pet' => $pet instanceof Pet ? [
                'id' => $pet->id,
                'name' => $pet->name,
                'type' => $pet->type,
                'hunger' => $pet->hunger,
                'happiness' => $pet->happiness,
            ] : null,
        ]);
    }

    public function buy(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'item' => ['required', 'string', 'max:64'],
        ]);

        try {
            $result = $this->shop->buy($request->user(), $data['item']);
        } catch (RuntimeException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with(
            'success',
            "Куплено: {$result['item']['name']}. В инвентаре: {$result['quantity']}.",
        );
    }

    public function useItem(Request $request, Inventory $inventory): RedirectResponse
    {
        $pet = $request->user()->pet()->first();

        try {
            $result = $this->shop->consume($request->user(), $inventory, $pet);
        } catch (RuntimeException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', $result['message']);
    }
}
