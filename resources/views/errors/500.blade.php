@extends('errors.base')

@section('title', 'Ошибка сервера')
@section('label', '500')
@section('code', '500')
@section('heading', 'Запрос упал')
@section('message', 'Сервер не справился с запросом. Мы уже записали детали в лог — попробуйте позже.')
