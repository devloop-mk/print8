-- Items with a text brief or order attachments were still design_status = not_started.
-- Treat them as in_progress (brief received, design work queued).

UPDATE internal_order_items AS i
SET
  design_status = 'in_progress',
  updated_at = now()
WHERE
  i.design_not_required = false
  AND i.design_status = 'not_started'
  AND (
    nullif(trim(coalesce(i.design_instructions, '')), '') IS NOT NULL
    OR nullif(trim(coalesce(i.item_notes, '')), '') IS NOT NULL
    OR EXISTS (
      SELECT 1
      FROM internal_order_attachments AS a
      WHERE a.order_id = i.order_id
    )
  );