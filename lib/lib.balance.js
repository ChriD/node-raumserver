'use strict';

/**
 * helpers for the balance requests (setBalance, getBalance), see #66
 *
 * The speakers take raw values from -3072 to 3072 (UPnP RenderingControl SetBalance / GetBalance). How fine they are
 * depends on the model: a Teufel Stereo M rounds to 12 steps on each side, a Raumfeld Stereo L takes nearly every
 * value. Therefore the requests use a percentage from -100 to 100 which is converted to the raw value, and the
 * speaker rounds it to what it supports
 */
var MAX_RAW = 3072;

module.exports = {

    MAX_PERCENT : 100,
    MAX_RAW : MAX_RAW,

    /**
     * @param {Number} a percentage from -100 to 100
     * @return {Number} the raw value for the speaker
     */
    percentToRaw(_percent)
    {
        return Math.round(_percent * MAX_RAW / 100);
    },

    /**
     * @param {Number} a raw value of the speaker
     * @return {Number} the percentage, rounded to a whole number
     */
    rawToPercent(_raw)
    {
        return Math.round(_raw * 100 / MAX_RAW);
    },

    /**
     * @param {Number} a raw value
     * @return {Number} the value limited to -3072 to 3072
     */
    limitRaw(_raw)
    {
        return Math.max(-MAX_RAW, Math.min(MAX_RAW, _raw));
    },

    /**
     * @param {Object} the media renderer of the speaker
     * @return {Promise} a promise with the raw balance as number
     */
    getRaw(_mediaRenderer)
    {
        // node-raumkernel 1.2.22 has no method for the balance, so the UPnP action is called directly
        return _mediaRenderer.callAction("RenderingControl", "GetBalance", {}).then(function(_data){
            return parseInt(_data.CurrentBalance);
        });
    },

    /**
     * @param {Object} the media renderer of the speaker
     * @param {Number} the raw balance from -3072 to 3072
     * @return {Promise} a promise with no result
     */
    setRaw(_mediaRenderer, _raw)
    {
        return _mediaRenderer.callAction("RenderingControl", "SetBalance", { "DesiredBalance" : _raw });
    }
};
