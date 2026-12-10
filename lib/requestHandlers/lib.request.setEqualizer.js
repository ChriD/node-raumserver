'use strict';
var RequestMediaRenderer = require('../lib.base.requestMediaRenderer');
var Equalizer = require('../lib.equalizer');

/**
 * sets the equalizer (bass, mid and treble) of the speaker of a room, see #100
 *
 * 'low', 'mid' and 'high' are steps from -10 to 10, the same as in the Raumfeld app. Instead of a step the raw value
 * of the speaker can be given with 'lowDB', 'midDB' and 'highDB' (-1536 to 1536). The speaker rounds raw values to
 * the nearest step. Values which are not given keep their current value. The speaker returns the new values with
 * GetFilter only after a short moment
 */
module.exports = class Request_SetEqualizer extends RequestMediaRenderer
{
    constructor()
    {
        super();
    }


    isAllowedForRoomRenderer()
    {
        return true;
    }

    isAllowedForVirtualRenderer()
    {
        return false;
    }

    isRoomScope()
    {
       return true;
    }


    /**
     * reads a whole number from the query
     * @param {String} the name of the query parameter
     * @param {Number} the largest allowed value (the smallest is the negative of it)
     * @return {Number} the value, or null if the parameter is not given
     */
    getWholeNumber(_key, _max)
    {
        var text = this.getQueryValue(_key, "").toString().trim();
        if(text === "")
            return null;
        var value = parseInt(text);
        if(!/^[-+]?\d+$/.test(text) || value < -_max || value > _max)
            throw new Error("'" + _key + "' has to be a whole number from -" + _max + " to " + _max);
        return value;
    }


    /**
     * reads the raw value of one band from the query, given as step or as raw value
     * @param {Object} the band (see Equalizer.BANDS)
     * @return {Number} the raw value, or null if the band is not given
     */
    getBandValue(_band)
    {
        var step = this.getWholeNumber(_band.step, Equalizer.MAX_STEP);
        var value = this.getWholeNumber(_band.raw, Equalizer.MAX_VALUE);
        if(step !== null && value !== null)
            throw new Error("Use either '" + _band.step + "' or '" + _band.raw + "', not both");
        if(step !== null)
            return Equalizer.stepToValue(step);
        return value;
    }


    async runAction(_resolve, _reject, _mediaRendererVirtual, _mediaRendererRoom, _roomUdn)
    {
        try
        {
            if(!_mediaRendererRoom)
                throw new Error("This request needs a room identifier!");

            var values = {};
            var missing = false;
            for(var band of Equalizer.BANDS)
            {
                values[band.upnp] = this.getBandValue(band);
                if(values[band.upnp] === null)
                    missing = true;
            }

            if(values.LowDB === null && values.MidDB === null && values.HighDB === null)
                throw new Error("This request needs at least one of the options low, mid and high (or lowDB, midDB and highDB)");

            // the device always needs all three values, so the ones which are not given keep their current value
            if(missing)
            {
                var current = await _mediaRendererRoom.getFilter();
                for(var band of Equalizer.BANDS)
                {
                    if(values[band.upnp] === null)
                        values[band.upnp] = parseInt(current[band.upnp]);
                }
            }

            _resolve(await _mediaRendererRoom.setFilter(values.LowDB, values.MidDB, values.HighDB));
        }
        catch(_exception)
        {
            _reject(_exception);
        }
    }
}
