import streamDeck from "@elgato/streamdeck";

import { LoadMonitorProfile } from "./actions/load-monitor-profile";

streamDeck.actions.registerAction(new LoadMonitorProfile());
streamDeck.connect();
