import frappe


def ensure_custom_field(fieldname, label, fieldtype, insert_after, length=None):
    if frappe.db.exists("Custom Field", {"dt": "HD Ticket", "fieldname": fieldname}):
        return
    field = {
        "doctype": "Custom Field",
        "dt": "HD Ticket",
        "fieldname": fieldname,
        "label": label,
        "fieldtype": fieldtype,
        "insert_after": insert_after,
        "read_only": 1 if fieldname == "campus_resolution_note" else 0,
        "no_copy": 1,
        "permlevel": 8 if fieldname == "campus_resolution_note" else 0,
    }
    if length:
        field["length"] = length
    frappe.get_doc(field).insert(ignore_permissions=True)


def ensure_in_progress_status():
    if frappe.db.exists("HD Ticket Status", {"label_agent": "In Progress"}):
        return
    # The Open category keeps the SLA clock active while the support team investigates.
    frappe.get_doc({
        "doctype": "HD Ticket Status",
        "label_agent": "In Progress",
        "label_customer": "In Progress",
        "different_view": 0,
        "enabled": 1,
        "order": 20,
        "category": "Open",
    }).insert(ignore_permissions=True)


def setup_configuration():
    if not frappe.db.exists("DocType", "HD Ticket"):
        frappe.log_error("Frappe Helpdesk is not installed; CampusCare setup was skipped.", "CampusCare setup")
        return
    ensure_custom_field("campus_category", "Campus Category", "Data", "ticket_type", 80)
    ensure_custom_field("campus_resolution_note", "Campus Resolution Note", "Small Text", "description")
    ensure_in_progress_status()
    frappe.clear_cache(doctype="HD Ticket")


def after_install():
    setup_configuration()


def after_migrate():
    setup_configuration()
