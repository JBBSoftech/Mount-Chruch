const fs = require('fs');
const path = require('path');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Log rotation configuration
const MAX_LOG_SIZE = 5 * 1024 * 1024; // 5MB per log file
const MAX_LOG_FILES = 7; // Keep only last 7 days of logs

// Clean up old log files
function cleanOldLogs() {
  try {
    const files = fs.readdirSync(logsDir);
    const logFiles = files.filter(f => f.endsWith('.log'));
    
    // Sort by modification time (oldest first)
    logFiles.sort((a, b) => {
      const statA = fs.statSync(path.join(logsDir, a));
      const statB = fs.statSync(path.join(logsDir, b));
      return statA.mtime - statB.mtime;
    });
    
    // Delete old files beyond the limit
    while (logFiles.length > MAX_LOG_FILES) {
      const oldFile = logFiles.shift();
      fs.unlinkSync(path.join(logsDir, oldFile));
      console.log(`Deleted old log file: ${oldFile}`);
    }
  } catch (error) {
    console.error('Error cleaning old logs:', error.message);
  }
}

// Check and rotate log file if it exceeds size limit
function rotateLogFileIfNeeded(logFile) {
  try {
    if (!fs.existsSync(logFile)) return;
    
    const stats = fs.statSync(logFile);
    if (stats.size > MAX_LOG_SIZE) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const rotatedFile = logFile.replace('.log', `-${timestamp}.log`);
      fs.renameSync(logFile, rotatedFile);
      console.log(`Rotated log file: ${logFile} -> ${rotatedFile}`);
      
      // Trigger cleanup after rotation
      cleanOldLogs();
    }
  } catch (error) {
    console.error('Error rotating log file:', error.message);
  }
}

// Request logger middleware
const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  const { method, url, ip } = req;
  const userAgent = req.get('user-agent') || 'Unknown';
  
  // Log request details
  const requestLog = {
    timestamp: new Date().toISOString(),
    method,
    url,
    ip,
    userAgent,
    body: method !== 'GET' ? JSON.stringify(req.body).substring(0, 500) : undefined
  };
  
  // Capture response
  const originalSend = res.send;
  res.send = function (data) {
    const responseTime = Date.now() - startTime;
    const statusCode = res.statusCode;
    
    // Log response details
    const responseLog = {
      ...requestLog,
      statusCode,
      responseTime: `${responseTime}ms`,
      success: statusCode >= 200 && statusCode < 400
    };
    
    // Write to log file
    const logEntry = JSON.stringify(responseLog) + '\n';
    const logFile = path.join(logsDir, `requests-${new Date().toISOString().split('T')[0]}.log`);
    
    // Rotate log if needed before writing
    rotateLogFileIfNeeded(logFile);
    
    fs.appendFile(logFile, logEntry, (err) => {
      if (err) console.error('Log file write failed:', err.message);
    });
    
    // Log slow requests (> 1 second)
    if (responseTime > 1000) {
      console.warn(`Slow request detected: ${method} ${url} - ${responseTime}ms`);
    }
    
    // Log errors
    if (statusCode >= 400) {
      console.error(`Error response: ${method} ${url} - ${statusCode}`);
    }
    
    originalSend.call(this, data);
  };
  
  next();
};

// Error logger middleware
const errorLogger = (err, req, res, next) => {
  const errorLog = {
    timestamp: new Date().toISOString(),
    error: {
      message: err.message,
      stack: err.stack,
      name: err.name
    },
    request: {
      method: req.method,
      url: req.url,
      ip: req.ip,
      body: req.body
    }
  };
  
  const logEntry = JSON.stringify(errorLog) + '\n';
  const logFile = path.join(logsDir, `errors-${new Date().toISOString().split('T')[0]}.log`);
  
  // Rotate log if needed before writing
  rotateLogFileIfNeeded(logFile);
  
  fs.appendFile(logFile, logEntry, (appendErr) => {
    if (appendErr) console.error('Error log write failed:', appendErr.message);
  });
  
  console.error('Error logged:', errorLog.error.message);
  next(err);
};

module.exports = {
  requestLogger,
  errorLogger
};
