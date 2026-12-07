<?php

namespace App\Http\Controllers;

use App\Models\Macro;
use App\Services\PetCareService;
use App\Services\PetService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Macros are saved pet actions ("feed", "play", "wash") — not SQL yet.
 */
class MacroController extends Controller
{
    public const ACTION_LABELS = [
        'feed' => 'Покормить',
        'play' => 'Поиграть',
        'wash' => 'Помыть',
    ];

    public function __construct(private readonly PetService $pets) {}

    public function index(Request $request): Response
    {
        $macros = $request->user()
            ->macros()
            ->latest()
            ->get()
            ->map(fn (Macro $macro): array => [
                'id' => $macro->id,
                'name' => $macro->name,
                'action' => $macro->sql_query,
                'action_label' => self::ACTION_LABELS[$macro->sql_query] ?? $macro->sql_query,
                'created_at' => $macro->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Macros', [
            'macros' => $macros,
            'actions' => collect(self::ACTION_LABELS)
                ->map(fn (string $label, string $value): array => ['value' => $value, 'label' => $label])
                ->values(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:60'],
            'action' => ['required', 'string', 'in:'.implode(',', PetService::ACTIONS)],
        ]);

        $request->user()->macros()->create([
            'name' => $data['name'],
            'sql_query' => $data['action'],
        ]);

        return back()->with('success', "Макрос «{$data['name']}» сохранён.");
    }

    public function destroy(Request $request, Macro $macro): RedirectResponse
    {
        $this->authorizeOwner($request, $macro);

        $macro->delete();

        return back()->with('success', 'Макрос удалён.');
    }

    public function run(Request $request, Macro $macro): RedirectResponse
    {
        $this->authorizeOwner($request, $macro);

        $pet = $request->user()->pet()->first();

        if ($pet === null) {
            return back()->with('error', 'У вас нет активного питомца.');
        }

        app(PetCareService::class)->decay($pet);

        $action = in_array($macro->sql_query, PetService::ACTIONS, true) ? $macro->sql_query : 'feed';
        $result = $this->pets->apply($pet, $action, 'good');

        return back()->with('success', "Макрос «{$macro->name}»: {$result['message']}");
    }

    private function authorizeOwner(Request $request, Macro $macro): void
    {
        abort_unless($macro->user_id === $request->user()?->id, 403);
    }
}
