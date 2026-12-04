'use strict'; 
var RequestSetVolume = require('./lib.request.setVolume');

module.exports = class Request_VolumeDown extends RequestSetVolume
{
    constructor()
    {
        super();
    }
    
    
    useRelativeValue()
    {
        return true;
    }
    
    
    volumeMultiplier()
    {
        return -1;
    }


    /**
     * step by 1 if no 'value' parameter is given
     */
    defaultValue()
    {
        return 1;
    }

}