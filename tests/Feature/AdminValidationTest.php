<?php

namespace Tests\Feature;

use App\Models\Pet;
use App\Models\PetSkin;
use App\Models\PetSpecies;
use App\Models\User;
use App\Services\SchemaStructureValidator;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminValidationTest extends TestCase
{
    use DatabaseTransactions;

    private function admin(): User
    {
        $user = User::create([
            'name' => 'Validation Admin',
            'email' => 'validation.admin.'.uniqid().'@example.com',
            'password' => Hash::make('password'),
            'role' => 'admin',
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function player(): User
    {
        return User::create([
            'name' => 'Validation Player',
            'email' => 'validation.player.'.uniqid().'@example.com',
            'password' => Hash::make('password'),
            'role' => 'user',
            'email_verified_at' => now(),
        ]);
    }

    private function species(string $suffix = ''): PetSpecies
    {
        return PetSpecies::create([
            'slug' => 'validation-'.uniqid().$suffix,
            'name' => 'Validation '.uniqid().$suffix,
            'rarity' => 'common',
            'description' => 'Validation species',
            'sprite_type' => 'kitten',
            'sort_order' => 0,
            'is_active' => true,
            'is_admin_only' => false,
        ]);
    }

    public function test_admin_can_grant_a_pet_by_catalog_species_id(): void
    {
        $admin = $this->admin();
        $player = $this->player();
        $species = $this->species();

        $this->actingAs($admin)
            ->post("/admin/users/{$player->id}/pet", ['species_id' => $species->id])
            ->assertSessionHasNoErrors();

        $pet = Pet::where('user_id', $player->id)->firstOrFail();

        $this->assertSame($species->id, $pet->species_id);
        $this->assertSame($species->sprite_type, $pet->type);
    }

    public function test_admin_pet_grant_rejects_unknown_species_id(): void
    {
        $admin = $this->admin();
        $player = $this->player();

        $this->actingAs($admin)
            ->post("/admin/users/{$player->id}/pet", ['species_id' => 999999])
            ->assertSessionHasErrors('species_id');
    }

    public function test_wheel_prize_rejects_duplicate_and_missing_model_ids(): void
    {
        $admin = $this->admin();
        $skin = PetSkin::create([
            'name' => 'Validation skin '.uniqid(),
            'type' => 'hat',
            'layer_type' => 'hat',
            'rarity' => 'common',
            'image_path' => 'skins/validation.svg',
        ]);

        $payload = [
            'wheel_slug' => 'skins',
            'prize_type' => 'skin',
            'prize_id' => $skin->id,
            'weight' => 5,
        ];

        $this->actingAs($admin)
            ->post('/admin/catalog/prizes', $payload)
            ->assertSessionHasNoErrors();

        $this->actingAs($admin)
            ->post('/admin/catalog/prizes', $payload)
            ->assertSessionHasErrors('prize_id');

        $this->actingAs($admin)
            ->post('/admin/catalog/prizes', array_merge($payload, ['prize_id' => 999999]))
            ->assertSessionHasErrors('prize_id');
    }

    public function test_admin_order_rejects_duplicate_table_names_and_ids(): void
    {
        $admin = $this->admin();

        $schema = [
            'tables' => [
                ['id' => 'table-1', 'name' => 'items', 'columns' => [['name' => 'id', 'type' => 'bigint']]],
                ['id' => 'table-1', 'name' => 'items', 'columns' => [['name' => 'id', 'type' => 'bigint']]],
            ],
        ];

        $this->actingAs($admin)
            ->post('/admin/orders', [
                'title' => 'Duplicate schema',
                'description' => 'Must be rejected',
                'reward' => 500,
                'difficulty' => 'easy',
                'target_schema' => json_encode($schema),
                'trap_blocks' => '[]',
            ])
            ->assertSessionHasErrors('target_schema');
    }

    public function test_admin_order_rejects_duplicate_column_names(): void
    {
        $admin = $this->admin();

        $schema = [
            'tables' => [[
                'name' => 'items',
                'columns' => [
                    ['name' => 'title', 'type' => 'varchar'],
                    ['name' => 'TITLE', 'type' => 'varchar'],
                ],
            ]],
        ];

        $this->actingAs($admin)
            ->post('/admin/orders', [
                'title' => 'Duplicate columns',
                'description' => 'Must be rejected',
                'reward' => 500,
                'difficulty' => 'easy',
                'target_schema' => json_encode($schema),
                'trap_blocks' => '[]',
            ])
            ->assertSessionHasErrors('target_schema');
    }

    public function test_canvas_rejects_duplicate_node_ids(): void
    {
        $errors = app(SchemaStructureValidator::class)->validateUserSchema([
            'nodes' => [
                ['id' => 'node-1', 'table' => 'items', 'columns' => [['name' => 'id', 'type' => 'bigint']]],
                ['id' => 'node-1', 'table' => 'orders', 'columns' => [['name' => 'id', 'type' => 'bigint']]],
            ],
            'edges' => [],
        ]);

        $this->assertNotEmpty($errors);
        $this->assertStringContainsString('Дубликат ID узла', implode(' ', $errors));
    }

    public function test_numeric_fields_reject_letters_and_exponents(): void
    {
        $admin = $this->admin();
        $player = $this->player();

        $this->actingAs($admin)
            ->post("/admin/users/{$player->id}/money", ['amount' => '12abc'])
            ->assertSessionHasErrors('amount');

        $this->actingAs($admin)
            ->post("/admin/users/{$player->id}/money", ['amount' => '1e3'])
            ->assertSessionHasErrors('amount');

        $this->actingAs($admin)
            ->post('/admin/orders', [
                'title' => 'Bad reward',
                'description' => 'Must be rejected',
                'reward' => '1e3',
                'difficulty' => 'easy',
                'target_schema' => '{"tables":[]}',
                'trap_blocks' => '[]',
            ])
            ->assertSessionHasErrors('reward');

        $this->actingAs($admin)
            ->post('/admin/catalog/species', [
                'slug' => 'validation-sort-'.uniqid(),
                'name' => 'Validation sort '.uniqid(),
                'rarity' => 'common',
                'sprite_type' => 'kitten',
                'sort_order' => 'abc',
            ])
            ->assertSessionHasErrors('sort_order');
    }
}
