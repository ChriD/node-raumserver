'use strict';
var RequestMediaRenderer = require('../lib.base.requestMediaRenderer');
var Equalizer = require('../lib.equalizer');

/**
 * returns the equalizer (bass, mid and treble) of the speaker of a room, see #100. 'low', 'mid' and 'high' are the
 * steps from -10 to 10 (as in the Raumfeld app), 'LowDB', 'MidDB' and 'HighDB' the raw values of the speaker
 * (-1536 to 1536)
 */
module.exports = class Request_GetEqualizer extends RequestMediaRenderer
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


    runAction(_resolve, _reject, _mediaRendererVirtual, _mediaRendererRoom, _roomUdn)
    {
        if(!_mediaRendererRoom)
        {
            _reject(new Error("This request needs a room identifier!"));
            return;
        }

        _mediaRendererRoom.getFilter().then(function(_data){
                var result = {};
                for(var band of Equalizer.BANDS)
                    result[band.step] = Equalizer.valueToStep(parseInt(_data[band.upnp]));
                for(var band of Equalizer.BANDS)
                    result[band.upnp] = parseInt(_data[band.upnp]);
                _resolve(result);
            }).catch(function(_data){
                _reject(_data);
            });
    }
}
