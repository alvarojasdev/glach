-- Office names in Spanish. Codes are the stable identifiers and do not change.
UPDATE "offices" AS o SET "name" = v."name"
FROM (VALUES
  ('GRAND_MASTER',         'Gran Maestro'),
  ('GRAND_FIRST_WARDEN',   'Gran Primer Vigilante'),
  ('GRAND_SECOND_WARDEN',  'Gran Segundo Vigilante'),
  ('GRAND_SECRETARY',      'Gran Secretario'),
  ('GRAND_TREASURER',      'Gran Tesorero'),
  ('GRAND_CHAPLAIN',       'Gran Capellán'),
  ('GRAND_HOSPITALLER',    'Gran Hospitalario'),
  ('GRAND_INSPECTOR',      'Gran Inspector'),
  ('WORSHIPFUL_MASTER',    'Venerable Maestro'),
  ('SENIOR_WARDEN',        'Primer Vigilante'),
  ('JUNIOR_WARDEN',        'Segundo Vigilante'),
  ('SECRETARY',            'Secretario'),
  ('TREASURER',            'Tesorero'),
  ('MASTER_OF_CEREMONIES', 'Maestro de Ceremonias'),
  ('SENIOR_DEACON',        'Primer Diácono'),
  ('JUNIOR_DEACON',        'Segundo Diácono'),
  ('INNER_GUARD',          'Guarda Interior'),
  ('TYLER',                'Cubridor')
) AS v("code", "name")
WHERE o."code" = v."code";
