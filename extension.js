import GLib from 'gi://GLib';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import Gio from 'gi://Gio';
import St from 'gi://St';

function makeDynamicCss(panelColor) {
    return `
#panel {
    background-color: ${panelColor};
}
`;
}

export default class PanelColor extends Extension {

    enable() {
        this.settings = this.getSettings();
        this.interface_settings = new Gio.Settings({ schema_id: 'org.gnome.desktop.interface' });

        this._stylesheetFile = null;
        this.color_signal_ids = [];

        // signals
        this._signalId = this.interface_settings.connect('changed::color-scheme', () => this.reloadTheme());

        this.color_signal_ids.push(
            this.settings.connect('changed::default-color', () => {
                this.createFiles();
                this.reloadTheme();
            })
        );

        this.color_signal_ids.push(
            this.settings.connect('changed::other-color', () => {
                this.createFiles();
                this.reloadTheme();
            })
        );

        this.createFiles();
        this.reloadTheme();
    }

    disable() {
        // Disconnect signals
        if (this.interface_settings && this._signalId) {
            this.interface_settings.disconnect(this._signalId);
            this._signalId = null;
        }

        for (let id of this.color_signal_ids) {
            if (id && this.settings) this.settings.disconnect(id);
        }
        this.color_signal_ids = null;

        if (this._stylesheetFile) {
            let themeContext = St.ThemeContext.get_for_stage(global.stage);
            themeContext.get_theme().unload_stylesheet(this._stylesheetFile);
        }

        this.settings = null;
        this.interface_settings = null;
        this._stylesheetFile = null;
    }

    createFiles() {
        const parent_folder = Gio.File.new_for_uri(import.meta.url).get_parent();
        const baseFile = parent_folder.resolve_relative_path('stylesheets/base.css');
        const baseCss = baseFile.load_contents(null)[1].toString();

        let defaultColor = this.settings.get_string("default-color");
        let otherColor = this.settings.get_string("other-color");

        let defaultCss = makeDynamicCss(defaultColor) + '\n' + baseCss;
        let otherCss = makeDynamicCss(otherColor) + '\n' + baseCss;

        // write into parent folder
        try {
            const defaultPath = parent_folder.resolve_relative_path('stylesheets/default.css').get_path();
            GLib.file_set_contents(defaultPath, defaultCss);

            const otherPath = parent_folder.resolve_relative_path('stylesheets/other.css').get_path();
            GLib.file_set_contents(otherPath, otherCss);
        }
        catch (e) {
            log(`panel-color: failed to write default/other css files: ${e}`);
        }
    }


    reloadTheme() {
        const colorScheme = this.getColorscheme();
        let cssFile = Gio.File.new_for_uri(import.meta.url).get_parent().resolve_relative_path(`stylesheets/${colorScheme}.css`);

        // Unload old stylesheet
        let themeContext = St.ThemeContext.get_for_stage(global.stage);
        if (this._stylesheetFile) {
            themeContext.get_theme().unload_stylesheet(this._stylesheetFile);
            this._stylesheetFile = null;
        }

        this._stylesheetFile = Gio.File.new_for_path(cssFile.get_path());
        themeContext.get_theme().load_stylesheet(this._stylesheetFile);
    }

    getColorscheme() {
        let colorScheme = this.interface_settings.get_string('color-scheme');
        return colorScheme == 'default' ? 'default' : 'other';
    }
}

