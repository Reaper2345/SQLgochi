<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PetSkin;
use App\Models\PetSpecies;
use App\Models\WheelPrize;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use App\Rules\SafeSvg;
use App\Services\AdminLogService;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    private const RARITIES = ['common', 'rare', 'epic', 'legendary'];

    private const SLOTS = ['hat', 'glasses', 'collar', 'shirt'];

    private const SPRITE_TYPES = ['kitten', 'cat', 'matted_cat', 'hamster', 'dog', 'adm_ham_egp'];

    public function index(): Response
    {
        return Inertia::render('Admin/Catalog', [
            'species' => PetSpecies::orderBy('sort_order')->get(),
            'skins' => PetSkin::orderBy('type')->orderBy('name')->get(),
            'prizes' => WheelPrize::orderBy('wheel_slug')->orderBy('id')->get(),
            'rarities' => self::RARITIES,
            'slots' => self::SLOTS,
            // The main wheel is configured in config/wheel.php; only the
            // database-backed skin wheel is editable from the catalog.
            'wheels' => ['skins'],
            'spriteTypes' => collect(self::SPRITE_TYPES)
                ->map(fn (string $value): array => ['value' => $value, 'label' => $value === 'adm_ham_egp' ? 'AA24' : $value])
                ->values(),
        ]);
    }

    public function storeSpecies(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'max:64', 'alpha_dash', Rule::unique('pet_species', 'slug')],
            'name' => ['required', 'string', 'max:128', Rule::unique('pet_species', 'name')],
            'rarity' => ['required', Rule::in(self::RARITIES)],
            'description' => ['nullable', 'string', 'max:255'],
            'sprite_type' => ['required', Rule::in(self::SPRITE_TYPES)],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'is_active' => ['boolean'],
        ]);

        PetSpecies::create(array_merge($data, [
            'description' => $data['description'] ?? '',
            'sort_order' => $data['sort_order'] ?? 0,
            'is_active' => $data['is_active'] ?? true,
        ]));

        app(AdminLogService::class)->record(auth()->user(), 'catalog.species.created', 'Добавлен вид питомца.');

        return back()->with('success', 'Питомец добавлен в каталог.');
    }

    public function updateSpecies(Request $request, PetSpecies $species): RedirectResponse
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'max:64', 'alpha_dash', Rule::unique('pet_species', 'slug')->ignore($species->id)],
            'name' => ['required', 'string', 'max:128', Rule::unique('pet_species', 'name')->ignore($species->id)],
            'rarity' => ['required', Rule::in(self::RARITIES)],
            'description' => ['nullable', 'string', 'max:255'],
            'sprite_type' => ['required', Rule::in(self::SPRITE_TYPES)],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'is_active' => ['boolean'],
        ]);

        $species->update(array_merge($data, ['description' => $data['description'] ?? '']));

        // Keep already-issued pets in sync when the species sprite changes.
        $species->pets()->update(['type' => $species->sprite_type]);

        app(AdminLogService::class)->record(auth()->user(), 'catalog.species.updated', 'Изменён вид питомца.');

        return back()->with('success', 'Питомец обновлён.');
    }

    public function destroySpecies(PetSpecies $species): RedirectResponse
    {
        WheelPrize::query()
            ->where('prize_type', 'pet')
            ->where('prize_id', $species->id)
            ->delete();

        $species->delete();

        app(AdminLogService::class)->record(auth()->user(), 'catalog.species.deleted', 'Удалён вид питомца.');

        return back()->with('success', 'Питомец удалён из каталога.');
    }

    public function storeSkin(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:128', Rule::unique('pet_skins', 'name')->where('type', (string) $request->input('type'))],
            'type' => ['required', Rule::in(self::SLOTS)],
            'rarity' => ['required', Rule::in(self::RARITIES)],
            'svg_content' => ['nullable', 'string', 'max:20000', new SafeSvg()],
        ]);

        PetSkin::create([
            'name' => $data['name'],
            'type' => $data['type'],
            'layer_type' => $data['type'],
            'rarity' => $data['rarity'],
            'image_path' => 'skins/custom-'.uniqid().'.svg',
            'svg_content' => $data['svg_content'] ?? null,
        ]);

        app(AdminLogService::class)->record(auth()->user(), 'catalog.skin.created', 'Создан скин.');

        return back()->with('success', 'Скин создан.');
    }

    public function updateSkin(Request $request, PetSkin $skin): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:128', Rule::unique('pet_skins', 'name')->where('type', (string) $request->input('type'))->ignore($skin->id)],
            'type' => ['required', Rule::in(self::SLOTS)],
            'rarity' => ['required', Rule::in(self::RARITIES)],
            'svg_content' => ['nullable', 'string', 'max:20000', new SafeSvg()],
        ]);

        $skin->update([
            'name' => $data['name'],
            'type' => $data['type'],
            'layer_type' => $data['type'],
            'rarity' => $data['rarity'],
            'svg_content' => $data['svg_content'] ?? null,
        ]);

        app(AdminLogService::class)->record(auth()->user(), 'catalog.skin.updated', 'Изменён скин.');

        return back()->with('success', 'Скин обновлён.');
    }

    public function destroySkin(PetSkin $skin): RedirectResponse
    {
        WheelPrize::query()
            ->where('prize_type', 'skin')
            ->where('prize_id', $skin->id)
            ->delete();

        $skin->delete();

        app(AdminLogService::class)->record(auth()->user(), 'catalog.skin.deleted', 'Удалён скин.');

        return back()->with('success', 'Скин удалён.');
    }

    public function storePrize(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'wheel_slug' => ['required', Rule::in(['skins'])],
            'prize_type' => ['required', Rule::in(['pet', 'skin', 'currency', 'food'])],
            'prize_id' => ['nullable', 'integer', 'min:1'],
            'amount' => ['nullable', 'integer', 'min:0'],
            'weight' => ['required', 'integer', 'min:0', 'max:1000'],
        ]);

        $type = $data['prize_type'];
        $prizeId = $data['prize_id'] ?? null;

        if ($data['wheel_slug'] === 'skins' && $type !== 'skin') {
            throw ValidationException::withMessages([
                'prize_type' => 'В колесе скинов могут быть только скины.',
            ]);
        }

        if (in_array($type, ['pet', 'skin'], true)) {
            if ($prizeId === null) {
                throw ValidationException::withMessages(['prize_id' => 'Для этого приза нужен ID модели.']);
            }

            $exists = $type === 'pet'
                ? PetSpecies::query()->whereKey($prizeId)->exists()
                : PetSkin::query()->whereKey($prizeId)->exists();

            if (! $exists) {
                throw ValidationException::withMessages(['prize_id' => 'Модель с таким ID не найдена в каталоге.']);
            }

            if ($type === 'pet' && PetSpecies::query()->whereKey($prizeId)->where('is_admin_only', true)->exists()) {
                throw ValidationException::withMessages(['prize_id' => 'Админ-модель нельзя добавлять в колесо.']);
            }

            if ($type === 'skin' && PetSkin::query()->whereKey($prizeId)->where('is_admin_only', true)->exists()) {
                throw ValidationException::withMessages(['prize_id' => 'Админ-скин нельзя добавлять в колесо.']);
            }

            $duplicate = WheelPrize::query()
                ->where('wheel_slug', $data['wheel_slug'])
                ->where('prize_type', $type)
                ->where('prize_id', $prizeId)
                ->exists();

            if ($duplicate) {
                throw ValidationException::withMessages(['prize_id' => 'Этот ID уже добавлен в это колесо.']);
            }
        }

        if (in_array($type, ['currency', 'food'], true) && (int) ($data['amount'] ?? 0) < 1) {
            throw ValidationException::withMessages(['amount' => 'Укажите количество больше нуля.']);
        }

        WheelPrize::create($data + ['is_active' => true]);

        app(AdminLogService::class)->record(auth()->user(), 'catalog.prize.created', 'Добавлен приз колеса.');

        return back()->with('success', 'Приз добавлен.');
    }

    public function updatePrize(Request $request, WheelPrize $prize): RedirectResponse
    {
        $data = $request->validate([
            'weight' => ['sometimes', 'integer', 'min:0', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $prize->update($data);

        app(AdminLogService::class)->record(auth()->user(), 'catalog.prize.updated', 'Изменён приз колеса.');

        return back()->with('success', 'Приз обновлён.');
    }

    public function destroyPrize(WheelPrize $prize): RedirectResponse
    {
        $prize->delete();

        app(AdminLogService::class)->record(auth()->user(), 'catalog.prize.deleted', 'Удалён приз колеса.');

        return back()->with('success', 'Приз удалён.');
    }
}
