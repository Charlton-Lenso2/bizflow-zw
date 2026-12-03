-- Generate unique sale numbers at the database level.
-- The sequence is global across businesses to prevent collisions.

CREATE SEQUENCE IF NOT EXISTS public.sales_sale_number_seq
    AS bigint
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE OR REPLACE FUNCTION public.generate_sale_number()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_sequence_value bigint;
    v_business_date text;
BEGIN
    v_sequence_value := pg_catalog.nextval(
        'public.sales_sale_number_seq'::pg_catalog.regclass
    );

    v_business_date := pg_catalog.to_char(
        pg_catalog.now() AT TIME ZONE 'Africa/Harare',
        'YYYYMMDD'
    );

    RETURN
        'SALE-'
        || v_business_date
        || '-'
        || pg_catalog.lpad(v_sequence_value::text, 6, '0');
END;
$function$;

REVOKE ALL ON FUNCTION public.generate_sale_number() FROM PUBLIC;

GRANT EXECUTE
ON FUNCTION public.generate_sale_number()
TO authenticated, service_role;

ALTER TABLE public.sales
    ALTER COLUMN sale_number
    SET DEFAULT public.generate_sale_number();

CREATE UNIQUE INDEX IF NOT EXISTS sales_sale_number_uidx
    ON public.sales (sale_number);
