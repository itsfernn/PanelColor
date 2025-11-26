import Adw from "gi://Adw";
import Gtk from "gi://Gtk";
import Gdk from "gi://Gdk";

import { ExtensionPreferences } from "resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js";

export default class Preferences extends ExtensionPreferences {

    fillPreferencesWindow(window) {
        const settings = this.getSettings();


        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup({
            title: "Panel Colors",
            description: "Set the panel background colors for light/dark mode.",
        });

        // Add rows for both color keys
        group.add(_colorRow(settings, "default-color"));
        group.add(_colorRow(settings, "other-color"));

        page.add(group);
        window.add(page);
    }
}

function _colorRow(settings, schemaKey) {
    const schema = settings.settings_schema;
    const keyInfo = schema.get_key(schemaKey);

    const summary = keyInfo.get_summary();
    const row = new Adw.ActionRow({
        title: summary ?? schemaKey,
    });

    const colorDialog = new Gtk.ColorDialog();
    const button = new Gtk.ColorDialogButton({
        dialog: colorDialog,
    });

    // Load initial color from settings
    const rgba = new Gdk.RGBA();
    rgba.parse(settings.get_string(schemaKey));
    button.rgba = rgba;

    // Update GSettings when user picks a new color
    button.connect("notify::rgba", () => {
        const newRgba = button.rgba;
        settings.set_string(schemaKey, newRgba.to_string());
    });

    row.add_suffix(button);
    row.activatable_widget = button;

    return row;
}
