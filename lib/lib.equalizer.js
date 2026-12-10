'use strict';

/**
 * helpers for the equalizer requests (setEqualizer, getEqualizer), see #100
 *
 * The speakers take values from -1536 to 1536 (probably 1/256 dB, so -6 dB to +6 dB) and round them to the nearest of
 * 21 steps of 153.6 (-10 to +10, the same steps as the sliders in the Raumfeld app). Tested with a Raumfeld Stereo L
 * and a Teufel Stereo M. The requests use these steps, the raw values can still be used for devices which may work
 * with finer steps
 */
var STEP_VALUE = 1536 / 10;

module.exports = {

    MAX_STEP : 10,
    MAX_VALUE : 1536,

    /**
     * the three bands, with the name of the step option and of the raw option / UPnP argument
     */
    BANDS : [
        { "step" : "low",  "raw" : "lowDB",  "upnp" : "LowDB" },
        { "step" : "mid",  "raw" : "midDB",  "upnp" : "MidDB" },
        { "step" : "high", "raw" : "highDB", "upnp" : "HighDB" }
    ],

    /**
     * @param {Number} a step from -10 to 10
     * @return {Number} the raw value for the speaker
     */
    stepToValue(_step)
    {
        return Math.round(_step * STEP_VALUE);
    },

    /**
     * @param {Number} a raw value of the speaker
     * @return {Number} the nearest step
     */
    valueToStep(_value)
    {
        return Math.round(_value / STEP_VALUE);
    }
};
