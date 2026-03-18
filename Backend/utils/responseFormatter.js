class ResponseFormatter {
    static success(data, message = 'Success', statusCode = 200) {
        return {
            success: true,
            message,
            data,
            timestamp: new Date().toISOString()
        };
    }

    static error(message = 'Error', statusCode = 500, errors = null) {
        return {
            success: false,
            message,
            errors,
            timestamp: new Date().toISOString()
        };
    }

    static paginated(data, page, limit, total, message = 'Success') {
        return {
            success: true,
            message,
            data,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit),
                hasNext: page < Math.ceil(total / limit),
                hasPrev: page > 1
            },
            timestamp: new Date().toISOString()
        };
    }

    static created(data, message = 'Resource created successfully') {
        return this.success(data, message, 201);
    }

    static noContent() {
        return {
            success: true,
            statusCode: 204
        };
    }

    static badRequest(message = 'Bad request', errors = null) {
        return this.error(message, 400, errors);
    }

    static unauthorized(message = 'Unauthorized') {
        return this.error(message, 401);
    }

    static forbidden(message = 'Forbidden') {
        return this.error(message, 403);
    }

    static notFound(message = 'Resource not found') {
        return this.error(message, 404);
    }

    static conflict(message = 'Conflict occurred') {
        return this.error(message, 409);
    }

    static serverError(message = 'Internal server error') {
        return this.error(message, 500);
    }
}

module.exports = ResponseFormatter;