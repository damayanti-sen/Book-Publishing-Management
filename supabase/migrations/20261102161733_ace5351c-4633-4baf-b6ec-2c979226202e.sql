CREATE OR REPLACE FUNCTION public.my_has_role(wanted public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role=wanted) $$;
REVOKE ALL ON FUNCTION public.my_has_role(public.app_role) FROM PUBLIC, anon; GRANT EXECUTE ON FUNCTION public.my_has_role(public.app_role) TO authenticated;
ALTER TABLE public.contracts ADD COLUMN author_id uuid REFERENCES public.profiles(id), ADD COLUMN terms text NOT NULL DEFAULT '';
UPDATE public.contracts c SET author_id=x.author_id FROM (SELECT book_id,(array_agg(DISTINCT author_id))[1] author_id FROM public.manuscripts WHERE book_id IS NOT NULL GROUP BY book_id HAVING count(DISTINCT author_id)=1) x WHERE c.book_id=x.book_id;
ALTER TABLE public.royalties ADD COLUMN period_start date, ADD COLUMN period_end date, ADD COLUMN applied_rate numeric;
CREATE INDEX ON public.contracts(author_id);
CREATE INDEX ON public.manuscript_reviews(manuscript_id,reviewer_id);
CREATE INDEX ON public.sales_records(book_id,sale_date);
DROP POLICY contracts_select ON public.contracts;
CREATE POLICY contracts_select ON public.contracts FOR SELECT TO authenticated USING (public.my_has_role('admin') OR public.my_has_role('editor') OR author_id=auth.uid());
DROP POLICY contracts_insert_editor ON public.contracts; DROP POLICY contracts_update_editor ON public.contracts;
CREATE POLICY contracts_insert_admin ON public.contracts FOR INSERT TO authenticated WITH CHECK(public.my_has_role('admin'));
CREATE POLICY contracts_update_admin ON public.contracts FOR UPDATE TO authenticated USING(public.my_has_role('admin')) WITH CHECK(public.my_has_role('admin'));
DROP POLICY royalties_select ON public.royalties;
CREATE POLICY royalties_select ON public.royalties FOR SELECT TO authenticated USING(public.my_has_role('admin') OR public.my_has_role('editor') OR EXISTS(SELECT 1 FROM public.contracts c WHERE c.id=contract_id AND c.author_id=auth.uid()));
REVOKE INSERT,UPDATE,DELETE ON public.royalties FROM authenticated;
REVOKE UPDATE,DELETE ON public.sales_records FROM authenticated;
DROP POLICY manuscript_reviews_insert_editor ON public.manuscript_reviews;
CREATE POLICY manuscript_reviews_insert_admin ON public.manuscript_reviews FOR INSERT TO authenticated WITH CHECK(public.my_has_role('admin'));
REVOKE UPDATE,DELETE ON public.manuscript_reviews FROM authenticated;
CREATE OR REPLACE FUNCTION public.guard_contract() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF NEW.author_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.manuscripts WHERE book_id=NEW.book_id AND author_id=NEW.author_id) THEN RAISE EXCEPTION 'Choose an author with a manuscript linked to this book'; END IF;
 IF NEW.royalty_rate<0 OR NEW.royalty_rate>100 OR NEW.advance_amount<0 THEN RAISE EXCEPTION 'Invalid royalty rate or advance'; END IF;
 IF NEW.start_date IS NOT NULL AND NEW.end_date IS NOT NULL AND NEW.end_date<NEW.start_date THEN RAISE EXCEPTION 'End date must follow start date'; END IF;
 IF TG_OP='UPDATE' AND EXISTS(SELECT 1 FROM public.royalties WHERE contract_id=OLD.id) AND (NEW.book_id IS DISTINCT FROM OLD.book_id OR NEW.author_id IS DISTINCT FROM OLD.author_id OR NEW.royalty_rate IS DISTINCT FROM OLD.royalty_rate OR NEW.start_date IS DISTINCT FROM OLD.start_date OR NEW.end_date IS DISTINCT FROM OLD.end_date) THEN RAISE EXCEPTION 'Statement-linked author, book, rate and dates cannot be changed'; END IF;
 RETURN NEW; END $$;
CREATE TRIGGER guard_contract BEFORE INSERT OR UPDATE ON public.contracts FOR EACH ROW EXECUTE FUNCTION public.guard_contract();
CREATE OR REPLACE FUNCTION public.guard_stock() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF NEW.stock_quantity<0 THEN RAISE EXCEPTION 'Stock cannot be negative'; END IF; RETURN NEW; END $$;
CREATE TRIGGER guard_stock BEFORE INSERT OR UPDATE ON public.books FOR EACH ROW EXECUTE FUNCTION public.guard_stock();
CREATE OR REPLACE FUNCTION public.apply_sale() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NOT (public.my_has_role('admin') OR public.my_has_role('editor') OR public.my_has_role('production')) THEN RAISE EXCEPTION 'Not authorized to record sales'; END IF;
 IF NEW.quantity<=0 OR NEW.gross_amount<0 OR NEW.sale_date>CURRENT_DATE THEN RAISE EXCEPTION 'Invalid quantity, revenue or sale date'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.book_id::text,0));
 IF EXISTS(SELECT 1 FROM public.royalties WHERE book_id=NEW.book_id AND NEW.sale_date BETWEEN period_start AND period_end) THEN RAISE EXCEPTION 'This sale date is already included in a royalty statement'; END IF;
 UPDATE public.books SET stock_quantity=stock_quantity-NEW.quantity WHERE id=NEW.book_id AND stock_quantity>=NEW.quantity;
 IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient stock'; END IF;
 NEW.unit_price=NEW.gross_amount/NEW.quantity; NEW.created_by=auth.uid(); RETURN NEW;
END $$;
CREATE TRIGGER apply_sale BEFORE INSERT ON public.sales_records FOR EACH ROW EXECUTE FUNCTION public.apply_sale();
CREATE OR REPLACE FUNCTION public.guard_manuscript() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF TG_OP='UPDATE' AND NOT(public.my_has_role('admin') OR public.my_has_role('editor')) AND (NEW.status IS DISTINCT FROM OLD.status OR NEW.author_id IS DISTINCT FROM OLD.author_id OR NEW.book_id IS DISTINCT FROM OLD.book_id) THEN RAISE EXCEPTION 'Only editing staff can change manuscript status or ownership'; END IF;
 IF TG_OP='INSERT' AND NOT(public.my_has_role('admin') OR public.my_has_role('editor')) AND NEW.status<>'submitted' THEN RAISE EXCEPTION 'New manuscripts must be submitted'; END IF;
 RETURN NEW; END $$;
CREATE TRIGGER guard_manuscript BEFORE INSERT OR UPDATE ON public.manuscripts FOR EACH ROW EXECUTE FUNCTION public.guard_manuscript();
CREATE OR REPLACE FUNCTION public.review_notifications() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NEW.status IS DISTINCT FROM OLD.status THEN
 INSERT INTO public.notifications(user_id,title,message,type) SELECT recipient,'Manuscript status changed',NEW.title||': '||replace(NEW.status::text,'_',' '),'review'::public.notification_type FROM (SELECT NEW.author_id recipient UNION SELECT reviewer_id FROM public.manuscript_reviews WHERE manuscript_id=NEW.id) r;
 END IF; RETURN NEW; END $$;
CREATE TRIGGER review_notifications AFTER UPDATE ON public.manuscripts FOR EACH ROW EXECUTE FUNCTION public.review_notifications();
CREATE OR REPLACE FUNCTION public.assign_review(p_manuscript uuid,p_editor uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE result uuid; BEGIN
 IF NOT public.my_has_role('admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
 PERFORM 1 FROM public.manuscripts WHERE id=p_manuscript FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Manuscript not found'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_editor AND role='editor') THEN RAISE EXCEPTION 'Choose an Editor'; END IF;
 IF EXISTS(SELECT 1 FROM public.manuscript_reviews WHERE manuscript_id=p_manuscript AND status IN ('pending','in_progress')) THEN RAISE EXCEPTION 'Complete the current review before assigning another'; END IF;
 INSERT INTO public.manuscript_reviews(manuscript_id,reviewer_id) VALUES(p_manuscript,p_editor) RETURNING id INTO result;
 UPDATE public.manuscripts SET status='under_review' WHERE id=p_manuscript; RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.decide_review(p_review uuid,p_decision public.review_status,p_comments text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE r public.manuscript_reviews; BEGIN
 SELECT * INTO r FROM public.manuscript_reviews WHERE id=p_review FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Review not found'; END IF;
 IF NOT(public.my_has_role('admin') OR (public.my_has_role('editor') AND r.reviewer_id=auth.uid())) THEN RAISE EXCEPTION 'Only the assigned Editor or an Admin can decide'; END IF;
 IF r.status NOT IN ('pending','in_progress') THEN RAISE EXCEPTION 'This review is already completed'; END IF;
 IF p_decision NOT IN ('approved','declined','revision_requested') OR length(trim(p_comments))=0 THEN RAISE EXCEPTION 'Choose a decision and enter review comments'; END IF;
 UPDATE public.manuscript_reviews SET status=p_decision,comments=trim(p_comments),reviewed_at=now() WHERE id=p_review;
 UPDATE public.manuscripts SET status=CASE p_decision WHEN 'approved' THEN 'accepted'::public.manuscript_status WHEN 'declined' THEN 'rejected'::public.manuscript_status ELSE 'revision_requested'::public.manuscript_status END WHERE id=r.manuscript_id;
END $$;
CREATE OR REPLACE FUNCTION public.calculate_royalty(p_contract uuid,p_start date,p_end date) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE c public.contracts; total numeric; units bigint; result uuid; BEGIN
 IF NOT(public.my_has_role('admin') OR public.my_has_role('editor')) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 SELECT * INTO c FROM public.contracts WHERE id=p_contract FOR UPDATE;
 IF NOT FOUND OR c.author_id IS NULL THEN RAISE EXCEPTION 'Choose a contract with an author'; END IF;
 IF p_start IS NULL OR p_end IS NULL OR p_end<p_start OR p_end>CURRENT_DATE OR (c.start_date IS NOT NULL AND p_start<c.start_date) OR (c.end_date IS NOT NULL AND p_end>c.end_date) THEN RAISE EXCEPTION 'Choose valid statement dates within the contract term'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(c.book_id::text,0));
 IF EXISTS(SELECT 1 FROM public.royalties WHERE contract_id=c.id AND (period_start IS NULL OR (period_start<=p_end AND period_end>=p_start))) THEN RAISE EXCEPTION 'This statement overlaps an existing statement or an undated legacy statement'; END IF;
 SELECT coalesce(sum(quantity),0),coalesce(sum(gross_amount),0) INTO units,total FROM public.sales_records WHERE book_id=c.book_id AND sale_date BETWEEN p_start AND p_end;
 INSERT INTO public.royalties(contract_id,book_id,period,period_start,period_end,applied_rate,units_sold,gross_amount,royalty_amount,created_by) VALUES(c.id,c.book_id,p_start::text||' to '||p_end::text,p_start,p_end,c.royalty_rate,units,total,round(total*c.royalty_rate/100,2),auth.uid()) RETURNING id INTO result; RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.record_royalty_payment(p_royalty uuid,p_date date) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NOT(public.my_has_role('admin') OR public.my_has_role('editor')) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF p_date IS NULL OR p_date>CURRENT_DATE THEN RAISE EXCEPTION 'Choose a valid payment date'; END IF;
 UPDATE public.royalties SET status='paid',paid_date=p_date WHERE id=p_royalty AND status='pending'; IF NOT FOUND THEN RAISE EXCEPTION 'Statement not found or already paid'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.assign_review(uuid,uuid),public.decide_review(uuid,public.review_status,text),public.calculate_royalty(uuid,date,date),public.record_royalty_payment(uuid,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.assign_review(uuid,uuid),public.decide_review(uuid,public.review_status,text),public.calculate_royalty(uuid,date,date),public.record_royalty_payment(uuid,date) TO authenticated;
REVOKE ALL ON FUNCTION public.apply_sale(),public.review_notifications(),public.guard_stock(),public.guard_contract(),public.guard_manuscript() FROM PUBLIC,anon,authenticated;