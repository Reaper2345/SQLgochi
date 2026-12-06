<?php

namespace Database\Seeders;

use App\Models\Achievement;
use Illuminate\Database\Seeder;

class AchievementSeeder extends Seeder
{
    public function run(): void
    {
        $achievements = [
            ['key' => 'first_order', 'title' => 'Первый заказ', 'description' => 'Сдайте первый заказ на бирже.', 'icon' => '✓', 'sort_order' => 1],
            ['key' => 'five_orders', 'title' => 'Пять заказов', 'description' => 'Сдайте пять заказов — вы уже ветеран.', 'icon' => '★', 'sort_order' => 2],
            ['key' => 'legendary_pet', 'title' => 'Легендарный питомец', 'description' => 'Заведите питомца легендарной редкости.', 'icon' => '♛', 'sort_order' => 3],
            ['key' => 'rich_architect', 'title' => 'Богатый архитектор', 'description' => 'Накопите 50 000 юаней.', 'icon' => '¥', 'sort_order' => 4],
            ['key' => 'wheel_regular', 'title' => 'Любитель колеса', 'description' => 'Сделайте 10 прокруток колеса.', 'icon' => '◉', 'sort_order' => 5],
            ['key' => 'ten_orders', 'title' => 'Десять заказов', 'description' => 'Сдайте десять заказов — вы гроза дедлайнов.', 'icon' => '✪', 'sort_order' => 6],
            ['key' => 'streak_seven', 'title' => 'Неделя в строю', 'description' => 'Заходите семь дней подряд.', 'icon' => '☀', 'sort_order' => 7],
            ['key' => 'first_sale', 'title' => 'Первый покупатель', 'description' => 'Продайте лот на аукционе.', 'icon' => '⇄', 'sort_order' => 8],
            ['key' => 'collector_five', 'title' => 'Коллекционер', 'description' => 'Соберите пять скинов.', 'icon' => '❖', 'sort_order' => 9],
        ];

        foreach ($achievements as $achievement) {
            Achievement::updateOrCreate(
                ['key' => $achievement['key']],
                $achievement + ['reward' => (float) config("economy.achievements.{$achievement['key']}", 0)],
            );
        }
    }
}
