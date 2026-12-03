# 3D-модели голов

Источник: SMK — Statens Museum for Kunst (Национальная галерея Дании), Королевская коллекция слепков.
Лицензия: Public Domain (на Sketchfab — CC0). Скачаны облегчённые STL с api.smk.dk 02.12.2026.

| Файл | Объект | Номер SMK |
|---|---|---|
| source/antinous.stl | Портрет Антиноя с венком из плюща | DEP454 |
| source/niobid.stl | Голова из группы Ниобид | KAS869 |
| source/david.stl | Голова Давида (Микеланджело) | KAS2232 |
| source/hypnos.stl | Гипнос | KAS900 |

Веб-версии (GLB, ~300 КБ, 90 тыс. треугольников, meshopt) — в `prototypes/statue/models/`.

Пересборка:
```bash
cd assets/3d/tools && npm install
```
```bash
node assets/3d/tools/stl2glb.mjs assets/3d/source/david.stl prototypes/statue/models/david.glb 90000 0 z
```
