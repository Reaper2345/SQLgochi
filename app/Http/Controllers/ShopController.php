<?php

namespace App\Http\Controllers;

use App\Models\Inventory;
use App\Models\Pet;
use App\Models\PetSpecies;
use App\Services\ShopService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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
            'species' => PetSpecies::where('is_active', true)->where('is_admin_only', false)
                ->orderBy('sort_order')
                ->get()
                ->map(fn (PetSpecies $row): array => [
                    'id' => $row->id,
                    'slug' => $row->slug,
                    'name' => $row->name,
                    'rarity' => $row->rarity,
                    'description' => $row->description,
                    'sprite_type' => $row->sprite_type,
                    'price' => (int) config("rarity.shop_prices.{$row->rarity}", 500),
                ])
                ->values(),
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


    /**
     * Buys a pet species for Yuan and stores a pets row with species_id.
     */
    public function purchaseSpecies(Request $request, PetSpecies $species): RedirectResponse
    {
        if (! $species->is_active || $species->is_admin_only) {
            abort(404);
        }

        $price = (int) config("rarity.shop_prices.{$species->rarity}", 500);
        $user = $request->user();

        try {
            $pet = DB::transaction(function () use ($user, $species, $price): Pet {
            $locked = \App\Models\User::query()->lockForUpdate()->findOrFail($user->id);

            if ((float) $locked->balance < $price) {
                throw new \RuntimeException('Недостаточно ¥ для покупки питомца.');
            }

            $locked->decrement('balance', $price);

            $owned = $locked->pets()->where('species_id', $species->id)->count();

            return $locked->pets()->create([
                'species_id' => $species->id,
                'type' => $species->sprite_type,
                'name' => $species->name.' '.($owned + 2),
                'hunger' => 70,
                'happiness' => 70,
                'level' => 1,
                'experience' => 0,
                'is_active' => false,
                'is_dead' => false,
            ]);
            });
        } catch (RuntimeException $exception) {
            return redirect()->route('shop.index')->with('error', $exception->getMessage());
        }

        return redirect()->route('shop.index')->with('success', "Куплен питомец «{$pet->name}» за {$price} ¥.");
    }

    public function useItem(Request $request, Inventory $inventory): RedirectResponse    {
        $pet = $request->user()->pet()->first();

        try {
            $result = $this->shop->consume($request->user(), $inventory, $pet);
        } catch (RuntimeException $exception) {
            return back()->with('error', $exception->getMessage());
        }

        return back()->with('success', $result['message']);
    }
}
