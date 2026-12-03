<?php
// Запасной шаблон: WordPress сюда попадает, только если не нашёл более точного.
if (is_singular()) { get_template_part('page'); return; }
get_template_part('archive');
