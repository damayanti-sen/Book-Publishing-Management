CREATE OR REPLACE FUNCTION public.guard_contract() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NEW.author_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=NEW.author_id AND role='author') THEN RAISE EXCEPTION 'Choose an Author'; END IF;
 IF NEW.royalty_rate<0 OR NEW.royalty_rate>100 OR NEW.advance_amount<0 THEN RAISE EXCEPTION 'Invalid royalty rate or advance'; END IF;
 IF NEW.start_date IS NOT NULL AND NEW.end_date IS NOT NULL AND NEW.end_date<NEW.start_date THEN RAISE EXCEPTION 'End date must follow start date'; END IF;
 IF TG_OP='UPDATE' AND EXISTS(SELECT 1 FROM public.royalties WHERE contract_id=OLD.id) AND (NEW.book_id IS DISTINCT FROM OLD.book_id OR NEW.author_id IS DISTINCT FROM OLD.author_id OR NEW.royalty_rate IS DISTINCT FROM OLD.royalty_rate OR NEW.start_date IS DISTINCT FROM OLD.start_date OR NEW.end_date IS DISTINCT FROM OLD.end_date) THEN RAISE EXCEPTION 'Statement-linked author, book, rate and dates cannot be changed'; END IF;
 RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.guard_contract() FROM PUBLIC,anon,authenticated;